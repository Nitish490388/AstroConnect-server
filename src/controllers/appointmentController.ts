

import { Request, Response } from "express";
import { PrismaClient } from "../generated/prisma";

const prisma = new PrismaClient();


export const bookAppointment = async (req: Request, res: Response) => {
  try {
    const { astrologerId, date, startTime, endTime } = req.body;
    const userId = req.user.id;

    if (req.user.role !== "USER") {
      return res
        .status(403)
        .json({ error: "Only users can book appointments." });
    }

    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);

    const dayEnd = new Date(date);
    dayEnd.setHours(23, 59, 59, 999);

    const result = await prisma.$transaction(async (tx) => {
      // 1️⃣ Create appointment
      const appointment = await tx.appointment.create({
        data: {
          userId: Number(userId),
          astrologerId: Number(astrologerId),
          date: new Date(date),
          startTime,
          endTime,
        },
      });

      // 2️⃣ Update astrologer availability
      const blockAvailability = await tx.availability.updateMany({
        data: {
          isBlocked: true,
        },
        where: {
          astrologerId: Number(astrologerId),
          date: {
          gte: dayStart,
          lte: dayEnd, 
        },
          startTime,
          endTime,
          isBlocked: false,
        },
      });

      return { appointment, blockAvailability };
    });

    res.status(200).json(result.appointment);
  } catch (error) {
    console.error("Error booking appointment:", error);
    res.status(500).json({ error: "Error booking appointment." });
  }
};

export const listAppointments = async (req: Request, res: Response) => {
  try {
    const { role, id } = req.user;
    console.log(role);
    

    const where = role === "ASTROLOGER" ? { astrologerId: id } : { userId: id };

    const appointments = await prisma.appointment.findMany({
      where,
      include: { astrologer: { include: { user: true } }, user: true },
    });

    res.json(appointments);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error listing appointments." });
  }
};

export const listAstroAppointments = async (req: Request, res: Response) => {
  try {
    const {astroId} = req.params;
    
    const appointments = await prisma.appointment.findMany({
      where: {
        astrologerId: Number(astroId)
      },
      include: {
        user: {
          select: {
            id: true,
            name: true
          }
        }
      }
    });

    res.json(appointments);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error listing appointments." });
  }
};

export const getAppointmentDetails = async (req: Request, res: Response) => {
  try {
    const appointmentId = Number(req.params.id);
    const { id: currentUserId, role } = req.user;

    const appointment = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: { astrologer: { include: { user: true } }, user: true },
    });

    if (!appointment) {
      return res.status(404).json({ error: "Appointment not found." });
    }

    if (
      appointment.userId !== currentUserId &&
      appointment.astrologerId !== currentUserId
    ) {
      return res
        .status(403)
        .json({ error: "Unauthorized access to appointment details." });
    }

    res.json(appointment);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error fetching appointment details." });
  }
};

export const rescheduleAppointment = async (req: Request, res: Response) => {
  try {
    const appointmentId = Number(req.params.id);
    const { date, startTime, endTime } = req.body;

    const { id: currentUserId } = req.user;

    const existingAppointment = await prisma.appointment.findUnique({
      where: { id: appointmentId },
    });

    if (!existingAppointment) {
      return res.status(404).json({ error: "Appointment not found." });
    }

    if (
      existingAppointment.userId !== currentUserId &&
      existingAppointment.astrologerId !== currentUserId
    ) {
      return res.status(403).json({
        error: "You are not authorized to reschedule this appointment.",
      });
    }

    const appointment = await prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        date: new Date(date),
        startTime,
        endTime,
        status: "RESCHEDULED",
      },
    });

    res.json(appointment);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error rescheduling appointment." });
  }
};

export const cancelAppointment = async (req: Request, res: Response) => {
  try {
    const appointmentId = Number(req.params.id);

    const { id: currentUserId } = req.user;

    const existingAppointment = await prisma.appointment.findUnique({
      where: { id: appointmentId },
    });

    if (!existingAppointment) {
      return res.status(404).json({ error: "Appointment not found." });
    }

    if (
      existingAppointment.userId !== currentUserId &&
      existingAppointment.astrologerId !== currentUserId
    ) {
      return res
        .status(403)
        .json({ error: "You are not authorized to cancel this appointment." });
    }

    const appointment = await prisma.appointment.update({
      where: { id: appointmentId },
      data: { status: "CANCELLED" },
    });

    res.json(appointment);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error cancelling appointment." });
  }
};

export const updateAppointmentStatus = async (req: Request, res: Response) => {
  try {
    const appointmentId = Number(req.params.id);
    const { status } = req.body;

    const { id: currentUserId, role } = req.user;

    if (role !== "ASTROLOGER") {
      return res
        .status(403)
        .json({ error: "Only astrologers can update the appointment status." });
    }

    const existingAppointment = await prisma.appointment.findUnique({
      where: { id: appointmentId },
    });

    if (!existingAppointment) {
      return res.status(404).json({ error: "Appointment not found." });
    }

    if (existingAppointment.astrologerId !== currentUserId) {
      return res.status(403).json({
        error: "You are not the assigned astrologer for this appointment.",
      });
    }

    const appointment = await prisma.appointment.update({
      where: { id: appointmentId },
      data: { status },
    });

    res.json(appointment);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error updating appointment status." });
  }
};
