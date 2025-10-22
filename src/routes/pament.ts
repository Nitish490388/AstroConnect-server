import { Router } from "express";
import { authMiddleware } from "../middlewares/auth";
import { createOrder, verifyPayment, getAllPayments } from "../controllers/paymentController"

const router = Router();

// ✅ Create Razorpay order
router.post("/create", authMiddleware, createOrder);

// ✅ Verify payment
router.post("/verify", authMiddleware, verifyPayment);

// ✅ Get all payments (Admin)
router.get("/", authMiddleware, getAllPayments);

export default router;