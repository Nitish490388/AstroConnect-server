import {Router} from "express"
import { createRoom, getAstrologerChatRooms, getUserChatRooms, } from "../controllers/chat";
import { authMiddleware } from "../middlewares/auth";

const router = Router();

router.post("/createroom",authMiddleware, createRoom);
router.get("/createroom/user/:userId",authMiddleware, getUserChatRooms);
router.get("/createroom/astrologer/:astrologerId",authMiddleware, getAstrologerChatRooms);

export default router;