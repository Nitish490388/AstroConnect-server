import { Router } from "express";
import { authorizeRoles } from "../middlewares/roleAuth";
import { 
  getAllUsers, 
  getPendingAstrologers, 
  approveAstrologer, 
  getAppointmentsSummary, 
  getPaymentSummary 
} from "../controllers/admin";

const router = Router();

const ADMIN_AUTH = authorizeRoles("ADMIN");

router.get("/users", ADMIN_AUTH, getAllUsers);

router.get("/astrologers/pending", ADMIN_AUTH, getPendingAstrologers);

router.patch("/astrologers/approve/:id", ADMIN_AUTH, approveAstrologer);

router.get("/appointments", ADMIN_AUTH, getAppointmentsSummary);

router.get("/payments", ADMIN_AUTH, getPaymentSummary);

export default router;