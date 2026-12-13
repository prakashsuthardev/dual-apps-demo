import { kafka, TOPIC } from "./kafkaClient.js";

// Reads user-events and forwards each event to that user's Socket.IO room (user:<id>).
export async function startConsumer(io) {
  const consumer = kafka.consumer({ groupId: "client-socket-group" });
  await consumer.connect();
  await consumer.subscribe({ topic: TOPIC });

  await consumer.run({
    eachMessage: async ({ message }) => {
      let event;
      try {
        event = JSON.parse(message.value.toString());
      } catch {
        console.error("Skipping malformed user-events message");
        return;
      }

      const room = `user:${event.userId}`;
      if (event.type === "BALANCE_UPDATED") {
        io.to(room).emit("balance_updated", { amount: event.amount });
      } else if (event.type === "ACCOUNT_LOCKED") {
        io.to(room).emit("account_locked");
        // A locked account must not keep receiving live updates.
        io.in(room).disconnectSockets(true);
      }
    },
  });
}
