import { WebSocket } from "ws";
import { PrismaClient } from "../../generated/prisma";
import { wss } from "../index"; // ✅ Import the existing WebSocket server

const prisma = new PrismaClient();

// 🧩 Define TypeScript interfaces
interface Client {
  socket: WebSocket;
  userId: number;
  role: "USER" | "ASTROLOGER";
  roomId: number;
}

// Map of roomId → connected clients
const clients = new Map<number, Client[]>();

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
          case "JOIN": {
            const { userId, role, roomId } = payload;
            console.log(`👤 User ${userId} joined room ${roomId} (${role})`);

            if (!clients.has(roomId)) clients.set(roomId, []);
            const roomClients = clients.get(roomId)!; // Avoid duplicate connections

            const alreadyJoined = roomClients.find((c) => c.socket === socket);
            if (!alreadyJoined) {
              roomClients.push({ socket, userId, role, roomId });
            } // Fetch previous chat messages

            const oldMessages = await prisma.chatMessage.findMany({
              where: { roomId },
              orderBy: { createdAt: "asc" },
            });

            socket.send(
              JSON.stringify({
                type: "PREVIOUS_MESSAGES",
                payload: oldMessages,
              })
            );
            break;
          } // 💬 Handle new messages

          case "MESSAGE": {
            const { userId, role, roomId, content } = payload;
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

            const roomClients = clients.get(roomId) || [];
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
