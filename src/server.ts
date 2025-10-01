import path from "path";
import * as grpc from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";

import kafkaProducer from "./kafka/producer";
import prisma from "./config/database";
import config from "./config/index";
import { catalogService } from "./services/catalogService";

// Load proto
const packageDefinition = protoLoader.loadSync(
  path.join(__dirname, "../proto/catalog.proto")
);
const catalogProto = grpc.loadPackageDefinition(packageDefinition);

// Create gRPC server
const grpcServer = new grpc.Server();

grpcServer.addService(
  (catalogProto.catalog as any).CatalogService.service,
  catalogService
);

// Start gRPC server
grpcServer.bindAsync(
  `127.0.0.1:${config.service.grpcPort}`,
  grpc.ServerCredentials.createInsecure(),
  (error, port) => {
    if (error) {
      console.error("Failed to start gRPC server:", error);
      process.exit(1);
    }
    grpcServer.start();
    console.log(`Catalog gRPC Service running on port ${port}`);
  }
);

// Graceful shutdown
const gracefulShutdown = async (signal: string) => {
  console.log(`Received ${signal}, starting graceful shutdown...`);

  try {
    // Shutdown gRPC server
    grpcServer.tryShutdown(() => {
      console.log("gRPC server shutdown completed");
    });

    // Disconnect Kafka producer
    await kafkaProducer.disconnect();

    // Disconnect Prisma
    await prisma.$disconnect();

    console.log("Graceful shutdown completed");
    process.exit(0);
  } catch (error) {
    console.error("Error during shutdown:", error);
    process.exit(1);
  }
};

// Handle shutdown signals
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

// Handle unhandled promise rejections
process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled Rejection at:", promise, "reason:", reason);
  process.exit(1);
});

// Handle uncaught exceptions
process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception:", error);
  process.exit(1);
});
