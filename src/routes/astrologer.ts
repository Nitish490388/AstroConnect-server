import { Router } from "express";
import {
  approveAstrologer,
  createAstrologerProfileController,
  getAllApprovedAstrologer,
  getAstrologerById,
} from "../controllers/astrologerController";
import {  authMiddleware } from "../middlewares/auth";
import { adminMiddleware } from "../middlewares/adminMiddleware";

const router = Router();

router.post("/",authMiddleware, createAstrologerProfileController);
router.get("/", getAllApprovedAstrologer);
router.get("/:id", getAstrologerById);
router.post("/:id",authMiddleware, adminMiddleware, approveAstrologer);

export default router;
