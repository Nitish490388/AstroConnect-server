import { Request, Response } from "express";
import crypto from "crypto";
import { PrismaClient } from "../generated/prisma";

const prisma = new PrismaClient();

export const handleRazorpayWebhook = async (req: Request, res: Response) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) {
      console.error("⚠️ RAZORPAY_WEBHOOK_SECRET is not defined.");
      return res.status(500).json({ message: "Server configuration error" });
    }

    const razorpaySignature = req.headers["x-razorpay-signature"] as string;

    // Check for signature presence
    if (!razorpaySignature) {
      console.error("⚠️ Missing 'x-razorpay-signature' header.");
      return res.status(400).json({ message: "Missing signature header" });
    }

    const generatedSignature = crypto
      .createHmac("sha256", webhookSecret)
      .update(JSON.stringify(req.body))
      .digest("hex");

    if (generatedSignature !== razorpaySignature) {
      console.error("⚠️ Invalid webhook signature");
      return res.status(400).json({ message: "Invalid signature" });
    }

    const event = req.body.event;

    const payload = req.body.payload?.payment?.entity;

    if (event === "payment.captured") {
      try {
        if (!payload) {
          console.warn(
            "⚠️ 'payment.captured' event received but payload is missing or incomplete."
          );
          return res
            .status(400)
            .json({ message: "Missing payment entity in payload" });
        }

        const { order_id, id: paymentId, amount } = payload;

        const payment = await prisma.payment.update({
          where: { orderId: order_id },
          data: {
            paymentId,
            status: "SUCCESS",

            amount: amount / 100,
          },
        });

        await prisma.appointment.update({
          where: { id: payment.appointmentId as number },
          data: { status: "ACCEPTED" },
        });

        console.log(`✅ Payment captured: ${paymentId} for Order: ${order_id}`);
      } catch (err) {
        console.error(`Error processing 'payment.captured' event:`, err);

        return res
          .status(200)
          .json({ message: "Event received, but internal error occurred" });
      }
    }

    if (event === "payment.failed") {
      try {
        if (!payload) {
          console.warn(
            "⚠️ 'payment.failed' event received but payload is missing or incomplete."
          );
          return res
            .status(400)
            .json({ message: "Missing payment entity in payload" });
        }

        const { order_id, id: paymentId } = payload;

        await prisma.payment.updateMany({
          where: { orderId: order_id },
          data: { paymentId, status: "FAILED" },
        });

        console.warn(`❌ Payment failed: ${paymentId} for Order: ${order_id}`);
      } catch (err) {
        console.error(`Error processing 'payment.failed' event:`, err);
        return res
          .status(200)
          .json({ message: "Event received, but internal error occurred" });
      }
    }
    res.status(200).json({ message: "Webhook received and processed" });
  } catch (err) {
    console.error("General Webhook error:", err);
    res.status(500).json({ message: "Server error during webhook processing" });
  }
};
