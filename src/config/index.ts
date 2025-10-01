import { config } from "dotenv";

// Load environment variables
config();

export interface ServiceConfig {
  name: string;
  version: string;
  env: string;
  grpcPort: number;
}

export interface AppConfig {
  service: ServiceConfig;
  logging: {
    level: string;
    format: string;
  };
}

const appConfig: AppConfig = {
  service: {
    name: process.env.SERVICE_NAME || "catalog-service",
    version: process.env.SERVICE_VERSION || "1.0.0",
    env: process.env.NODE_ENV || "development",
    grpcPort: parseInt(process.env.GRPC_PORT || "50052", 10),
  },

  logging: {
    level: process.env.LOG_LEVEL || "info",
    format: process.env.LOG_FORMAT || "json",
  },
};

export default appConfig;
