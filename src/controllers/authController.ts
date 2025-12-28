import { Request, Response } from "express";
import { success, error } from "../utils/responseWrapper";
import { loginSchema, registerSchema } from "../validation/authSchemas";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { PrismaClient } from "../generated/prisma";

const prisma = new PrismaClient();


const resisterController = async (req: Request, res: Response) => {
  try {
    const decoded = registerSchema.safeParse(req.body);
    if (!decoded.success) {
      res.send(error(404, decoded.error.message));
      return;
    }

    const { email, password, role } = decoded.data;

    const existingUser = await prisma.user.findUnique({
      where: {
        email: email,
      },
    });
    
    if (existingUser) {
      res.send(error(409, "email already exists!!"));
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        role,
      },
      select: { id: true, email: true },
    });

    const token = jwt.sign(
      { id: user.id, role },
      process.env.JWT_SECRET as string,
      {
        expiresIn: "3d",
      }
    );

    // Wallet creation Logic
    const wallet = await prisma.wallet.create({
      data: {
        userId: user.id,
      }
    });

    console.log(wallet);
    console.log("Remove ");
    

    res.send(success(201, { token }));
    return;
  } catch (err) {
    console.log(err);
    res.send(error(505, "Registration failed"));
    return;
  }
};

const signInController = async (req: Request, res: Response) => {
  try {
    const decoded = loginSchema.safeParse(req.body);

    if (!decoded.success) {
      const errorMessage = decoded.error.message;
      res.send(error(403, errorMessage));
      return;
    }

    const { email, password } = decoded.data;
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) return res.status(400).json({ error: "User not found" });

    const valid = await bcrypt.compare(password, user.password as string);
    if (!valid) return res.status(400).json({ error: "Invalid credentials" });

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET as string,
      { expiresIn: "3d" }
    );

    res.send(success(201, { token }));
    return;
  } catch (err) {
    console.log(err);
    res.send(error(505, "Signin failed"));
    return;
  }
};

const me = async (req: Request, res: Response) => {
  try {
    const userId = req.user.id;
    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
      include: {
        astrologer: true
      }
      // select: {
      //   id: true,
      //   name: true,
      //   email: true,
      //   role: true,
      //   dob: true,
      //   gender: true,
      //   birthPlace: true,
      //   birthTime: true,
      //   createdAt: true,
      //   updatedAt: true
      // },
    });
    res.status(201).json(user);
    return;
  } catch (err) {
    console.log(err);
    res.send(error(505, "Getting profile data failed"));
    return;
  }
};

export { resisterController, signInController, me };
