import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

interface JwtPayload {
  id: number; 
  role: "USER" | "ASTROLOGER" | "ADMIN";
}

declare global {
  namespace Express {
    interface Request {
      user: {
        id?: number; 
        role?: "USER" | "ASTROLOGER" | "ADMIN";
      };
    }
  }
}

export const authMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers["authorization"];
    let token: string | undefined;

    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1];
      
    } else {
      token = undefined;
    }

    if (!token) {
      res.status(401).json({ message: "No token provided, unauthorized." });
      return;
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET as string
    ) as JwtPayload;
    req.user = decoded;
    next();
  } catch (error) {
    console.error("Token verification failed:", error);
    res.status(403).json({ message: "Failed to authenticate token." });
    return;
  }
};
