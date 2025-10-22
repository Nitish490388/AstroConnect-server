import { Router } from "express";
import { handleRazorpayWebhook } from "../controllers/webhook"; 

const router = Router();
router.post("/webhook", handleRazorpayWebhook);

export default router;