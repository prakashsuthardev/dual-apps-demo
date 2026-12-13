import { kafka, TOPIC } from "./kafkaClient.js";

const producer = kafka.producer();
let ready = false;

// Creates the topic if it is missing, then connects the producer.
export async function connectProducer() {
  const admin = kafka.admin();
  await admin.connect();
  try {
    await admin.createTopics({ topics: [{ topic: TOPIC }], waitForLeaders: true });
  } finally {
    await admin.disconnect();
  }
  await producer.connect();
  ready = true;
}

// Called after the MySQL change is committed. A failed publish is logged, not thrown,
// so the API response still reflects the committed change.
export async function publishUserEvent(event) {
  if (!ready) {
    console.error(`Kafka not ready, dropped ${event.type} for user ${event.userId}`);
    return;
  }
  try {
    await producer.send({
      topic: TOPIC,
      messages: [{ key: String(event.userId), value: JSON.stringify(event) }],
    });
  } catch (err) {
    console.error(`Kafka publish failed for ${event.type}: ${err.message}`);
  }
}
