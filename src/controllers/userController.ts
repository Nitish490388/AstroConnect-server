import { Router, Request, Response } from "express";
import { PrismaClient } from "../../generated/prisma";

const prisma = new PrismaClient({});

const getUserProfileController = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Internal error" });
  }
};

const updateUserProfileController = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const { name, dob, gender, birthPlace, birthTime } = req.body;

    const updated = await prisma.user.update({
      where: { id },
      data: { name, dob, gender, birthPlace, birthTime },
    });

    res.json(updated);
  } catch (err: any) {
    console.error("Error updating user profile:", err);
    if (res.headersSent) return;
    res.status(500).json({ error: "Failed to update profile." });
  }
};

export { getUserProfileController, updateUserProfileController };
