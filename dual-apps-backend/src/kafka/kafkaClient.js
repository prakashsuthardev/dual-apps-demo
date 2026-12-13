import { Kafka, logLevel } from "kafkajs";

export const TOPIC = "user-events";

export const kafka = new Kafka({
  clientId: process.env.KAFKA_CLIENT_ID || "dual-portal-backend",
  brokers: [process.env.KAFKA_BROKER],
  logLevel: logLevel.WARN,
});
