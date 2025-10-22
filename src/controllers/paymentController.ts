import { Request, Response } from "express";
import { PrismaClient } from "../../generated/prisma";
import { razorpay } from "../config/razorpay";
import crypto from "crypto";

const prisma = new PrismaClient({});

/**
 * Creates a new Razorpay order and records it in the database.
 * @route POST /api/payments/create
 */
export const createOrder = async (req: Request, res: Response) => {
  try {
    const { appointmentId, amount } = req.body;

    const options = {
      amount: amount * 100, // Razorpay amount in paisa
      currency: "INR",
      receipt: `receipt_order_${appointmentId}`,
    };

    const order = await razorpay.orders.create(options);

    await prisma.payment.create({
      data: {
        appointmentId,
        orderId: order.id,
        amount,
        status: "PENDING",
      },
    });

    res.json({
      orderId: order.id,
      currency: order.currency,
      amount: order.amount,
      key: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    console.error("Error creating Razorpay order:", error);
    res.status(500).json({ message: "Failed to create payment order" });
  }
};

/**
 * Verifies the Razorpay payment signature and updates payment/appointment status.
 * @route POST /api/payments/verify
 */
export const verifyPayment = async (req: Request, res: Response) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
      .update(body)
      .digest("hex");

    const isValid = expectedSignature === razorpay_signature;

    if (!isValid) return res.status(400).json({ message: "Invalid signature" });

    const payment = await prisma.payment.update({
      where: { orderId: razorpay_order_id },
      data: {
        paymentId: razorpay_payment_id,
        status: "SUCCESS",
      },
    });

    // ✅ Mark appointment as confirmed
    await prisma.appointment.update({
      where: { id: payment.appointmentId },
      data: { status: "ACCEPTED" },
    });

    res.json({ message: "Payment verified successfully" });
  } catch (error) {
    console.error("Error verifying payment:", error);
    res.status(500).json({ message: "Failed to verify payment" });
  }
};

/**
 * Retrieves all payment records (Admin only).
 * @route GET /api/payments/
 */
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