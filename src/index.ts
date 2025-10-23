import express, { Request, Response } from "express";
import dotenv from "dotenv";
import cors from "cors";
import morgan from "morgan";
import bodyParser from "body-parser";
import authRouter from "./routes/auth";
import userRouter from "./routes/user";
import astrologerRouter from "./routes/astrologer";
import availabilityRouter from "./routes/availability";
import chatRouter from "./routes/chat"
import paymentRouter from "./routes/paymentRouter"
import { PrismaClient } from "../generated/prisma";
import adminRouter from "./routes/adminRouter";
import appointmentRouter from "./routes/appointment"
import WebSocket, { WebSocketServer } from "ws";
import { setupChatSocket } from "./ws/chatSocket";

dotenv.config({
  path: "./.env",
});

const origin = process.env.CORS_URL;

const app = express();

app.use(
  cors({
    origin,
    credentials: true,
  })
);

const PORT = process.env.PORT || (8001 as Number);
// Middlewares

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan("common"));


const prisma = new PrismaClient({});

// Webhook route → use raw body
app.use("/api/payments/webhook", bodyParser.raw({ type: "application/json" }));

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/user", userRouter);
app.use("/api/v1/astrologer", astrologerRouter);
app.use("/api/v1/availability", availabilityRouter);
app.use("/api/v1/appointment", appointmentRouter);

app.use("/api/v1/payment", paymentRouter);

app.use("/api/v1/chat", chatRouter);
app.use("/api/v1/admin", adminRouter);

// routes
app.get("/", (req: Request, res: Response) => {
  res.send("Hello World");
});






const httpServer = app.listen(PORT, () => {
  console.log(`🚀 Server + ws running on port ${PORT}`);
});

const wss = new WebSocketServer({ server: httpServer });
export { wss };

// wss.on("connection", (ws: WebSocket) => {
//   console.log("🔌 Client connected");

//   // ws.send("👋 Hello from the WebSocket server");

//   ws.on("message", (message) => {
//     console.log("📩 Received:", message.toString());

//     ws.send(`Echo: ${message}`);
//   });

//   ws.on("close", () => {
//     console.log("❌ Client disconnected");
//   });
// });

setupChatSocket(); 
