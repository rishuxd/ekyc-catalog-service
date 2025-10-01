import { Kafka, Producer } from "kafkajs";
import { Service } from "@prisma/client";

export interface ServiceEvent {
  type: "service-created" | "service-updated" | "service-deleted";
  service: Service;
  timestamp: Date;
}

class KafkaProducer {
  private kafka: Kafka;
  private producer: Producer;
  private connected: boolean = false;

  constructor() {
    this.kafka = new Kafka({
      clientId: process.env.KAFKA_CLIENT_ID || "catalog-service",
      brokers: [process.env.KAFKA_BROKER || "localhost:9092"],
    });
    this.producer = this.kafka.producer();
  }

  async connect(): Promise<void> {
    if (!this.connected) {
      await this.producer.connect();
      this.connected = true;
      console.log("Kafka producer connected");
    }
  }

  async disconnect(): Promise<void> {
    if (this.connected) {
      await this.producer.disconnect();
      this.connected = false;
      console.log("Kafka producer disconnected");
    }
  }

  async publishServiceEvent(event: ServiceEvent): Promise<void> {
    try {
      await this.connect();

      await this.producer.send({
        topic: event.type,
        messages: [
          {
            key: event.service.id,
            value: JSON.stringify(event),
            timestamp: event.timestamp.getTime().toString(),
          },
        ],
      });

      console.log(
        `Published ${event.type} event for service ${event.service.name}`
      );
    } catch (error) {
      console.error("Error publishing service event:", error);
      throw error;
    }
  }
}

export default new KafkaProducer();
