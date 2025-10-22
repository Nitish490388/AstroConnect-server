import { Request, Response } from "express";
import { PrismaClient } from "../../generated/prisma";

const prisma = new PrismaClient({});

const createRoom = async (req: Request, res: Response) => {
  try {
    const { userId, astroId } = req.body;
    console.log(userId, astroId);

    if (!userId || !astroId) {
      return res.status(400).send({ message: "Insufficient input" });
    }

    // ✅ Use the compound unique field name
    const existingRoom = await prisma.chatRoom.findUnique({
      where: {
        userId_astrologerId: {
          userId: Number(userId),
          astrologerId: Number(astroId),
        },
      },
    });

    if (existingRoom) {
      return res.status(200).send(existingRoom);
    }

    // ✅ Create a new room
    const room = await prisma.chatRoom.create({
      data: {
        userId: Number(userId),
        astrologerId: Number(astroId),
      },
    });

    return res.status(201).send(room);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Internal error" });
  }
};


export { createRoom };
