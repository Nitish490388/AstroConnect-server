import {Router} from "express";
import { createOrder, verifyPayment } from "../controllers/paymentController";
import { authMiddleware } from "../middlewares/auth";

const router = Router();

router.post("/create-order",authMiddleware, createOrder);
router.post("/verify",authMiddleware, verifyPayment);



export default router;