import { Request, Response } from "express";
import { PrismaClient } from "../../generated/prisma";
import { authMiddleware } from "../middlewares/auth";
import { parse, addHours, format } from "date-fns";
const prisma = new PrismaClient({});

const addWorkingHour = async (req: Request, res: Response) => {
  try {
    const astrologerId = Number(req.params.id);
    const { date, startTime, endTime } = req.body;

    if (!date || !startTime || !endTime) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // ✅ Parse date safely
    let parsedDate = new Date(date);
    if (isNaN(parsedDate.getTime())) {
      const fixedDate = new Date(`${date}T00:00:00.000Z`);
      if (isNaN(fixedDate.getTime())) {
        return res.status(400).json({ message: "Invalid date format" });
      }
      parsedDate = fixedDate;
    }

    // ✅ Check if slots already exist for that astrologer/date
    const existingSlot = await prisma.availability.findFirst({
      where: { astrologerId, date: parsedDate },
    });

    if (existingSlot) {
      return res
        .status(409)
        .json({ message: "Working slots already exist for this date." });
    }

    // ✅ Parse times into full DateTime
    const baseDate = parsedDate.toISOString().split("T")[0];
    const start = parse(`${baseDate} ${startTime}`, "yyyy-MM-dd HH:mm", new Date());
    const end = parse(`${baseDate} ${endTime}`, "yyyy-MM-dd HH:mm", new Date());

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({ message: "Invalid time format" });
    }

    if (start >= end) {
      return res.status(400).json({ message: "Invalid time range" });
    }

    // ✅ Generate 1-hour slots
    const slotsToCreate = [];
    let current = start;

    while (current < end) {
      const next = addHours(current, 1);
      if (next > end) break;

      slotsToCreate.push({
        astrologerId,
        date: parsedDate,
        startTime: format(current, "HH:mm"),
        endTime: format(next, "HH:mm"),
      });

      current = next;
    }

    if (slotsToCreate.length === 0) {
      return res.status(400).json({ message: "No valid hourly slots to create" });
    }

    // ✅ Insert all slots
    const createdSlots = await prisma.availability.createMany({
      data: slotsToCreate,
    });

    return res.status(201).json({
      message: "Working hours added successfully",
      totalCreated: createdSlots.count,
      slots: slotsToCreate,
    });
  } catch (error) {
    console.error("❌ Error adding working hours:", error);
    return res.status(500).json({ message: "Error in adding working hour!" });
  }
};

const getWorkingHours = async (req: Request, res: Response) => {
  try {
    const astrologerId = Number(req.params.id);

    const slots = await prisma.availability.findMany({
      where: {
        astrologerId,
      },
    });

    res.status(200).json(slots);
    return;
  } catch (error) {
    console.log(error);
    res.status(500).json("Error is getting working hour!");
    return;
  }
};

export const getAvailabilityByDate = async (req: Request, res: Response) => {
  try {
    const astrologerId = Number(req.params.id)
    const { date } = req.query

    if (!date) return res.status(400).json({ message: "Date is required" })

    const parsedDate = new Date(date as string)
    parsedDate.setHours(0, 0, 0, 0)
    const nextDate = new Date(parsedDate)
    nextDate.setDate(parsedDate.getDate() + 1)

    const slots = await prisma.availability.findMany({
      where: {
        astrologerId,
        date: {
          gte: parsedDate,
          lt: nextDate,
        },
      },
      orderBy: { startTime: "asc" },
      select: {
        id: true,
        startTime: true,
        endTime: true,
        isBlocked: true,
      },
    })

    return res.json(slots)
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Failed to fetch slots" })
  }
}


const getAvailabilityByMonth = async (req: Request, res: Response) => {
  try {
    const astrologerId = Number(req.params.id);
    const { year, month } = req.query;

    if (!year || !month) {
      return res.status(400).json({ message: "Year and month are required" });
    }

    const startDate = new Date(Number(year), Number(month) - 1, 1);
    const endDate = new Date(Number(year), Number(month), 0, 23, 59, 59);

    const availability = await prisma.availability.findMany({
      where: {
        astrologerId,
        date: {
          gte: startDate,
          lte: endDate,
        },
        isBlocked: false,
      },
      orderBy: { date: "asc" },
      select: { id: true, date: true },
    });

    return res.json(availability);
  } catch (error) {
    console.log(error);
    res.status(500).json("Error is getting working days!");
    return;
  }
};

const blockSlot = async (req: Request, res: Response) => {
  try {
    const slotId = Number(req.params.slotId);
    const slot = await prisma.availability.update({
      where: { id: slotId },
      data: { isBlocked: true },
    });
    res.json(slot);
    return;
  } catch (error) {
    console.log(error);
    res.status(500).json("Error is adding working hour!");
  }
};

const unblockSlot = async (req: Request, res: Response) => {
  try {
    const slotId = Number(req.params.slotId);
    const slot = await prisma.availability.update({
      where: { id: slotId },
      data: { isBlocked: false },
    });
    res.json(slot);
  } catch (error) {
    console.log(error);
    res.status(500).json("Error in unblocking slot");
  }
};

export {
  addWorkingHour,
  blockSlot,
  unblockSlot,
  getWorkingHours,
  getAvailabilityByMonth,
};
