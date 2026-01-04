import { WebSocket } from "ws";
import { wss } from "../index"; // ✅ Import the existing WebSocket server

import { PrismaClient } from "../generated/prisma";
import { Decimal } from "../generated/prisma/runtime/library";

const prisma = new PrismaClient();

// 🧩 Define TypeScript interfaces
interface Client {
  socket: WebSocket;
  userId: number;
  role: "USER" | "ASTROLOGER";
  roomId: number;
  sessionId?: number;
}

// Map of roomId → connected clients
const clients = new Map<number, Client[]>();

export const activeSessions = new Map<number, NodeJS.Timeout>();
export const sessionClients = new Map<number, Client[]>();

/**
 * Initialize WebSocket event listeners for chat functionality
 */
export const setupChatSocket = () => {
  if (!wss) {
    console.error("❌ WebSocketServer instance not found!");
    return;
  }

  console.log("💬 Chat WebSocket Server initialized");

  wss.on("connection", (socket: WebSocket) => {
    console.log("✅ New WebSocket client connected"); // 📨 Handle incoming messages from clients

    socket.on("message", async (rawData) => {
      try {
        const parsed = JSON.parse(rawData.toString());
        const { type, payload } = parsed;

        switch (
          type // 🧍 User joins a chat room
        ) {
          case "START_SESSION": {
            const { userId, role, roomId } = payload;
            console.log(`👤 User ${userId} joined room ${roomId} (${role})`);

            // 1️⃣ Fetch astrologer price
            const chatroom = await prisma.chatRoom.findUnique({
              where: {
                id: roomId,
              },
            });

            if (!roomId) {
              socket.send(
                JSON.stringify({
                  type: "ERROR",
                  payload: { message: "Chatroom unavailable" },
                })
              );
            }

            const astrologer = await prisma.astrologer.findFirst({
              where: {
                id: chatroom?.astrologerId,
              },
            });

            if (!astrologer || !astrologer.price) {
              socket.send(
                JSON.stringify({
                  type: "ERROR",
                  payload: { message: "Astrologer unavailable" },
                })
              );
              return;
            }

            // 2️⃣ Check wallet balance

            const wallet = await prisma.wallet.findFirst({
              where: {
                userId,
              },
            });

            let walletBalance: Decimal;
            if (!wallet) {
              walletBalance = Decimal(0);
            } else {
              walletBalance = wallet.balance;
            }

            let ratePerMinute = Decimal(0);
            if (astrologer && astrologer.price) {
              ratePerMinute = Decimal(astrologer.price);
            }

            if (!wallet || walletBalance < ratePerMinute) {
              socket.send(
                JSON.stringify({
                  type: "INSUFFICIENT_BALANCE",
                  payload: { message: "Imsufficient Balance" },
                })
              );
            }

            // 3️⃣ Create ChatSession
            const session = await prisma.chatSession.create({
              data: {
                roomId,
                userId,
                astrologerId: astrologer.id,
                ratePerMinute: astrologer.price,
              },
            });

            // 4️⃣ Register client

            const client: Client = {
              socket,
              userId,
              role: "USER",
              roomId,
              sessionId: session.id,
            };

            if (sessionClients.has(session.id)) {
              sessionClients.set(session.id, []);
            }

            sessionClients.get(session.id)!.push(client);

            // 5️⃣ Start billing timer
            // startBillingTimer(session.id, userId, astrologer.price);

            socket.send(
              JSON.stringify({
                type: "SESSION_STARTED",
                payload: session,
              })
            );

            break;
            // if (!clients.has(roomId)) clients.set(roomId, []);
            // const roomClients = clients.get(roomId)!; // Avoid duplicate connections

            // const alreadyJoined = roomClients.find((c) => c.socket === socket);
            // if (!alreadyJoined) {
            //   roomClients.push({ socket, userId, role, roomId });
            // } // Fetch previous chat messages

            // const oldMessages = await prisma.chatMessage.findMany({
            //   where: { roomId },
            //   orderBy: { createdAt: "asc" },
            // });

            // socket.send(
            //   JSON.stringify({
            //     type: "PREVIOUS_MESSAGES",
            //     payload: oldMessages,
            //   })
            // );
            // break;
          } // 💬 Handle new messages

          case "MESSAGE": {
            const { userId, role, roomId, content, sessionId } = payload;
            console.log(`💬 [Room ${roomId}] ${role} ${userId}: ${content}`); // **START: Added Room Validation Logic**

            const existingRoom = await prisma.chatRoom.findUnique({
              where: { id: roomId },
            });

            if (!existingRoom) {
              console.error(`❌ Chat room with ID ${roomId} does not exist.`);
              socket.send(
                JSON.stringify({
                  type: "ERROR",
                  message: `Chat room ${roomId} not found.`,
                })
              );
              return;
            } // **END: Added Room Validation Logic** // Save message in DB

            const session = await prisma.chatSession.findUnique({
              where: { id: sessionId },
            });

            if (!session || session.status !== "ACTIVE") {
              socket.send(
                JSON.stringify({
                  type: "ERROR",
                  message: "Chat session inactive",
                })
              );
              return;
            }

            const newMessage = await prisma.chatMessage.create({
              data: {
                roomId,
                senderId: userId,
                senderRole: role,
                content,
              },
            });

            const broadcastPayload = {
              type: "NEW_MESSAGE",
              payload: newMessage,
            }; // Broadcast to all clients in the room

            const roomClients = sessionClients.get(roomId) || [];
            roomClients.forEach((client) => {
              if (client.socket.readyState === WebSocket.OPEN) {
                client.socket.send(JSON.stringify(broadcastPayload));
              }
            });

            break;
          }

          default:
            console.warn("⚠️ Unknown WebSocket message type:", type);
        }
      } catch (err) {
        console.error("❌ Error handling WebSocket message:", err);
      }
    }); // ❎ Handle disconnect

    socket.on("close", () => {
      for (const [roomId, list] of clients.entries()) {
        clients.set(
          roomId,
          list.filter((c) => c.socket !== socket)
        );
      }
      console.log("🔌 WebSocket client disconnected");
    });
  });
};
