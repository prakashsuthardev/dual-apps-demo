import "dotenv/config";
import http from "node:http";
import express from "express";
import cors from "cors";
import adminRoutes from "./routes/adminRoutes.js";
import clientRoutes from "./routes/clientRoutes.js";
import { initSocket, getIo } from "./socket.js";
import { connectProducer } from "./kafka/producer.js";
import { startConsumer } from "./kafka/consumer.js";

// Names only: never print the values.
const REQUIRED_ENV = ["ADMIN_DB_URL", "CLIENT_DB_URL", "ADMIN_JWT_SECRET", "CLIENT_JWT_SECRET", "KAFKA_BROKER"];
const missing = REQUIRED_ENV.filter((name) => !process.env[name]);
if (missing.length) {
  console.error(`Missing environment variables: ${missing.join(", ")}`);
  process.exit(1);
}

const PORT = Number(process.env.PORT) || 5000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";
const ADMIN_ORIGIN = process.env.ADMIN_ORIGIN || "http://localhost:5174";
const ALLOWED_ORIGINS = [CLIENT_ORIGIN, ADMIN_ORIGIN];

const app = express();
app.use(cors({ origin: ALLOWED_ORIGINS }));
app.use(express.json());

app.get("/", (req, res) => res.send("Hello from backend"));
app.use("/api/admin", adminRoutes);
app.use("/api/client", clientRoutes);
app.use((req, res) => res.status(404).json({ message: "Not found" }));

// Internal error details are logged, never sent to the client.
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") return res.status(400).json({ message: "Invalid JSON body" });
  console.error("Request error:", err.message);
  res.status(500).json({ message: "Server error" });
});

const httpServer = http.createServer(app);
initSocket(httpServer, ALLOWED_ORIGINS);
httpServer.listen(PORT, () => console.log(`Backend listening on port ${PORT}`));

// Kafka can start after the backend, so retry instead of exiting.
async function connectKafka(attempts = 20, delayMs = 3000) {
  for (let i = 1; i <= attempts; i++) {
    try {
      await connectProducer();
      await startConsumer(getIo());
      console.log("Kafka producer and consumer connected");
      return;
    } catch (err) {
      console.log(`Kafka not ready (attempt ${i}/${attempts}): ${err.message}`);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  console.error("Kafka unavailable: balance and lock updates will not reach clients in real time.");
}
connectKafka();
