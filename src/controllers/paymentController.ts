import { Request, Response } from "express";
import { PrismaClient } from "../../generated/prisma";
import { razorpay } from "../config/razorpay";
import crypto from "crypto";

const prisma = new PrismaClient({});

export const createOrder = async (req: Request, res: Response) => {
  try {
    const { astrologerId,userId, date, startTime, endTime, amount } = req.body;

    if (
      !astrologerId ||
      !userId ||
      !date ||
      !startTime ||
      !endTime ||
      !amount
    ) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    // 🧾 Step 2: Create Razorpay Order
    const options = {
      amount: amount * 100, // Razorpay takes amount in paisa
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
    };

    const order = await razorpay.orders.create(options);

    // 💾 Step 3: Create Payment record (no appointment yet)
    const payment = await prisma.payment.create({
      data: {
        orderId: order.id,
        amount,
        currency: "INR",
        status: "PENDING",
        metaData: {
          astrologerId,
          userId,
          date,
          startTime,
          endTime,
        },
      },
    });

    res.status(201).json({
      success: true,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      key: process.env.RAZORPAY_KEY_ID,
      paymentId: payment.id,
    });
  } catch (error) {
    console.error("Error creating Razorpay order:", error);
    res.status(500).json({ message: "Failed to create payment order" });
  }
};


export const verifyPayment = async (req: Request, res: Response) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, appointmentData } = req.body;
    const { astrologerId, userId, date, startTime, endTime, amount } = appointmentData;

    // 1️⃣ Verify signature
    const generated_signature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
      .update(razorpay_order_id + "|" + razorpay_payment_id)
      .digest("hex");

    if (generated_signature !== razorpay_signature) {
      return res.status(400).json({ message: "Invalid signature" });
    }

    // 2️⃣ Transaction: Check slot + create appointment + block availability
    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(date);
    dayEnd.setHours(23, 59, 59, 999);

    try {
      const appointment = await prisma.$transaction(async (tx) => {
        // Check availability

        const availableSlot = await tx.availability.findFirst({
          where: {
            astrologerId: Number(astrologerId),
            date: { gte: dayStart, lte: dayEnd },
            startTime,
            endTime,
            isBlocked: false,
          },
        });
        
        if (!availableSlot) {
          throw new Error("Slot already booked");
        }

        // Create appointment
        const newAppointment = await tx.appointment.create({
          data: {
            userId: Number(userId),
            astrologerId: Number(astrologerId),
            date: new Date(date),
            startTime,
            endTime,
            status: "ACCEPTED",
          },
        });        

        // Block slot
        await tx.availability.updateMany({
          where: {
            astrologerId: Number(astrologerId),
            date: { gte: dayStart, lte: dayEnd },
            startTime,
            endTime,
            isBlocked: false,
          },
          data: { isBlocked: true },
        });

        return newAppointment;
      });

      // 3️⃣ Update Payment as SUCCESS
      await prisma.payment.update({
        where: { orderId: razorpay_order_id },
        data: {
          paymentId: razorpay_payment_id,
          status: "SUCCESS",
        },
      });

      res.status(200).json({ message: "Payment verified and appointment booked", appointment });
    } catch (err: any) {
      // Slot already booked
      if (err.message === "Slot already booked") {
        // Mark payment as FAILED
        await prisma.payment.update({
          where: { orderId: razorpay_order_id },
          data: { status: "FAILED" },
        });

        return res.status(409).json({ message: "Slot already booked. Payment will be refunded." });
      }

      throw err;
    }
  } catch (error) {
    console.error("Error in verifyPayment:", error);
    res.status(500).json({ message: "Something went wrong during payment verification." });
  }
};


export const getAllPayments = async (req: Request, res: Response) => {
  try {
    // Assuming req.user is populated by authMiddleware and has a 'role'
    if (req.user.role !== "ADMIN") {
      return res.status(403).json({ message: "Admin only" });
    }

    const payments = await prisma.payment.findMany({
      include: { appointment: true },
    });

    res.json(payments);
  } catch (error) {
    console.error("Error fetching all payments:", error);
    res.status(500).json({ message: "Failed to fetch payments" });
  }
};
