// socket.ts

import { Server } from "socket.io";
import http from "http";
import jwt from "jsonwebtoken";
import { PrismaClient } from "../generated/prisma"; // Adjust path as necessary

export const initializeSocketIO = (server: http.Server, prisma: PrismaClient) => {
  const io = new Server(server, {
    cors: { origin: "*" },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("No token"));
    try {
      const user = jwt.verify(token, process.env.JWT_SECRET!);
      (socket as any).user = user;
      next();
    } catch {
      next(new Error("Invalid token"));
    }
  });

  io.on("connection", (socket) => {
    const user = (socket as any).user;
    console.log(`✅ ${user.id} connected`);

    socket.on("joinAppointment", (appointmentId: number) => {
      socket.join(`appointment_${appointmentId}`);
    });

    socket.on("sendMessage", async (data) => {
      const { appointmentId, message } = data;
      const msg = await prisma.chatMessage.create({
        data: {
          appointmentId,
          senderId: user.id,
          message,
        },
        include: { sender: true },
      });
      io.to(`appointment_${appointmentId}`).emit("newMessage", msg);
    });

    socket.on("disconnect", () => console.log(`${user.id} disconnected`));
  });
};