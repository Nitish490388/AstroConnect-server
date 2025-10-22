import { Router } from "express";
import { getUserProfileController, updateUserProfileController } from "../controllers/userController";
import { authMiddleware } from "../middlewares/auth";

const router = Router();

router.get("/:id", authMiddleware, getUserProfileController);
router.put("/:id", authMiddleware, updateUserProfileController);

export default router;



