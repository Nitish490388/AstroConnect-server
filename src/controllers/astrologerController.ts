import { Request, Response } from "express";
import { PrismaClient } from "../../generated/prisma";

const prisma = new PrismaClient({});

const createAstrologerProfileController = async (
  req: Request, 
  res: Response
) => {
  try {
    const { bio, expertise, experience, price } = req.body;
    const userId = Number(req.user.id);

    const astrologer = await prisma.astrologer.create({
      data: { userId, bio, expertise, experience, price },
    });

    res.json(astrologer);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Failed in creating astrologer profile" });
  }
};

const getAllApprovedAstrologer = async (req: Request, res: Response) => {
  try {
    const astrologers = await prisma.astrologer.findMany({
      where: { isApproved: true },
      include: { user: true },
    });
    res.json(astrologers);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Failed in getting profile" });
  }
};

const approveAstrologer = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const approved = await prisma.astrologer.update({
      where: { id },
      data: { isApproved: true },
    });
    res.json(approved);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Failed in approving astrologer" });
  }
};

const getAstrologerById = async (req: Request, res: Response) => {
  try {
    const id:number = Number(req.params.id);

    const astrologer = await prisma.astrologer.findUnique({
      where: {
        id
      }, 
      include: {
        user: true
      }
    })
    console.log(astrologer);
    
    res.status(200).json(astrologer);
    return;
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Failed in approving astrologer" });
    return;
  }
};

export {
  createAstrologerProfileController,
  getAllApprovedAstrologer,
  approveAstrologer,
  getAstrologerById
};
