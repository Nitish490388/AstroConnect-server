

import { Router } from "express";
import { authMiddleware } from "../middlewares/auth";  
import {
  bookAppointment,
  listAppointments,
  getAppointmentDetails,
  rescheduleAppointment,
  cancelAppointment,
  updateAppointmentStatus,
  listAstroAppointments,
} from "../controllers/appointmentController"; 

const router = Router();

router.post("/", authMiddleware, bookAppointment);
router.get("/", authMiddleware, listAppointments);
router.get("/astrologer/:astroId", authMiddleware, listAstroAppointments);
router.get("/:id", authMiddleware, getAppointmentDetails);
router.patch("/:id/reschedule", authMiddleware, rescheduleAppointment);
router.patch("/:id/cancel", authMiddleware, cancelAppointment);
router.patch("/:id/status", authMiddleware, updateAppointmentStatus);

export default router;