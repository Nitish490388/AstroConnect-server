import {Router} from "express"
import { createRoom } from "../controllers/chat";

const router = Router();

router.post("/createroom", createRoom);

export default router;