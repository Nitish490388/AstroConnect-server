import { PrismaClient } from "../generated/prisma";
import { Decimal } from "../generated/prisma/runtime/library";
import { activeSessions, sessionClients } from "../ws/chatSocket";

const prisma = new PrismaClient();

export const startBillingTimer = (
  sessionId: number,
  userId: number,
  ratePerMinute: number
) => {
  const timer = setInterval(async() => {
    try {
      await prisma.$transaction(async (tx) => {
        const wallet = await tx.wallet.findUnique({
          where: { userId },
        });

        if (!wallet || wallet!.balance < Decimal(ratePerMinute)) {
          throw new Error("LOW_BALANCE");
        }

        await tx.wallet.update({
          where: { id: wallet.id },
          data: {
            balance: { decrement: ratePerMinute },
          },
        });

        await tx.walletTransaction.create({
          data: {
            walletId: wallet.id,
            amount: ratePerMinute,
            type: "CHAT_FEE",
            status: "SUCCESS",
            referenceId: String(sessionId),
          },
        });

      });
    } catch (error) {
        clearInterval(timer);
        activeSessions.delete(sessionId);

        await endChatSession(sessionId, "AUTO_ENDED");
        const clients = sessionClients.get(sessionId) || [];

        clients.forEach((c) =>
        c.socket.send(JSON.stringify({ type: "INSUFFICIENT_BALANCE" }))
      );

    }
  }, 60_000);

   activeSessions.set(sessionId, timer);
};


async function endChatSession(
  sessionId: number,
  status: "COMPLETED" | "AUTO_ENDED"
) {
  const session = await prisma.chatSession.findUnique({
    where: { id: sessionId },
  });

  if (!session || session.endedAt) return;

  const endedAt = new Date();
  const durationSec =
    (endedAt.getTime() - session.startedAt.getTime()) / 1000;

  await prisma.chatSession.update({
    where: { id: sessionId },
    data: {
      endedAt,
      durationSec: Math.floor(durationSec),
      status,
    },
  });
}
