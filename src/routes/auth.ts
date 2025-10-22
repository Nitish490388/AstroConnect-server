import { Router } from "express";
import { resisterController, signInController, me } from "../controllers/authController";
import { authMiddleware } from "../middlewares/auth";

const router = Router();

router.post("/register", resisterController);
router.post("/login", signInController);
router.get("/me",authMiddleware, me);

export default router;