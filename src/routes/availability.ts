import { Router } from "express";
import { 
    addWorkingHour,
    blockSlot,
    getAvailabilityByDate,
    getAvailabilityByMonth,
    getWorkingHours,
    unblockSlot,

 } from "../controllers/availabilityController";
import { authMiddleware } from "../middlewares/auth";

const router = Router();

router.get("/:id/availability",authMiddleware, getWorkingHours);

router.get("/:id/availability/month", authMiddleware, getAvailabilityByMonth)
router.get("/:id/availability/date", authMiddleware, getAvailabilityByDate)

router.post("/:id/availability",authMiddleware, addWorkingHour);
router.patch("/:id/availability/:slotId/block", authMiddleware, blockSlot);
router.patch("/:id/availability/:slotId/unblock", authMiddleware,unblockSlot)


export default router;