import { Request, Response } from "express";
import { PrismaClient } from "../../generated/prisma";


const prisma = new PrismaClient({});
// Get all users
export const getAllUsers = async (_: Request, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      where: { role: "USER" },
      select: { id: true, name: true, email: true, createdAt: true },
    });
    res.json(users);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error fetching users" });
  }
};

// Get astrologers (pending approval)
export const getPendingAstrologers = async (_: Request, res: Response) => {
  try {
    const astrologers = await prisma.astrologer.findMany({
      where: { isApproved: false },
      include: { user: { select: { name: true, email: true } } },
    });
    res.json(astrologers);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error fetching pending astrologers" });
  }
};

// Approve astrologer
export const approveAstrologer = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid Astrologer ID" });
    }
    const astrologer = await prisma.astrologer.update({
      where: { id },
      data: { isApproved: true },
    });
    res.json(astrologer);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error approving astrologer" });
  }
};

// Get appointments summary
export const getAppointmentsSummary = async (_: Request, res: Response) => {
  try {
    const appointments = await prisma.appointment.findMany({
      include: {
        user: { select: { name: true, email: true } },
        astrologer: { include: { user: { select: { name: true } } } },
        payment: true,
      },
    });
    res.json(appointments);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error fetching appointments summary" });
  }
};

// Get payment summary
export const getPaymentSummary = async (_: Request, res: Response) => {
  try {
    const payments = await prisma.payment.findMany({
      include: {
        appointment: {
          include: {
            user: { select: { name: true } },
            astrologer: { include: { user: { select: { name: true } } } },
          },
        },
      },
    });
    res.json(payments);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error fetching payment summary" });
  }
};