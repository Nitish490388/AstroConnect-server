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

const getUserChatRooms = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const rooms = await prisma.chatRoom.findMany({
      where: { userId: Number(userId) },
      select: {
        id: true, // chat room id
        astrologer: {
          select: {
            user: {
              select: {
                name: true, // astrologer name
              },
            },
          },
        },
      },
    });

    // Transform to include chatId and astrologer name
    const result = rooms.map((room) => ({
      id: room.id,
      name: room.astrologer.user.name,
    }));

    res.status(200).json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal error" });
  }
};

const getAstrologerChatRooms = async (req: Request, res: Response) => {
  try {
    const { astrologerId } = req.params;
    console.log(astrologerId);
    

    const rooms = await prisma.chatRoom.findMany({
      where: { astrologerId: Number(astrologerId) },
      select: {
        id: true, // chat room id
        user: {
          select: {
            name: true, // user name
          },
        },
      },
    });

    // Transform to include chatId and user name
    const result = rooms.map((room) => ({
      id: room.id,
      name: room.user.name,
    }));


    res.status(200).json(result);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Internal error" });
  }
};

export { createRoom, getUserChatRooms, getAstrologerChatRooms };
