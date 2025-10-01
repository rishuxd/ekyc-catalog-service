// gRPC service call context types
export interface GRPCCall<T = any> {
  request: T;
  metadata?: any;
}

export type GRPCCallback<T = any> = (error: Error | null, response?: T) => void;

// Error codes enum matching proto definition
export enum ErrorCode {
  NONE = 0,
  INVALID_INPUT = 1,
  SERVICE_EXISTS = 2,
  SERVICE_NOT_FOUND = 3,
  INTERNAL_ERROR = 4,
}

// Service status enum matching proto definition
export enum ServiceStatus {
  ACTIVE = 0,
  DEPRECATED = 1,
  BETA = 2,
}

// Service interface matching proto message
export interface Service {
  id: string;
  name: string;
  description: string;
  category: string;
  version: string;
  status: ServiceStatus;
  sandboxEndpoint: string;
  productionEndpoint: string;
  documentationUrl: string;
  createdAt: string;
  updatedAt: string;
}

// Request/Response interfaces matching proto messages
export interface CreateServiceRequest {
  name: string;
  description: string;
  category: string;
  version: string;
  status: ServiceStatus;
  sandboxEndpoint: string;
  productionEndpoint: string;
  documentationUrl: string;
}

export interface CreateServiceResponse {
  success: boolean;
  service?: Service;
  message: string;
  errorCode: ErrorCode;
}

export interface GetAllServicesRequest {
  category?: string;
  status?: ServiceStatus;
  search?: string;
}

export interface GetAllServicesResponse {
  success: boolean;
  services: Service[];
  count: number;
  message: string;
  errorCode: ErrorCode;
}

export interface GetServiceByIdRequest {
  id: string;
}

export interface GetServiceByIdResponse {
  success: boolean;
  service?: Service;
  message: string;
  errorCode: ErrorCode;
}

export interface UpdateServiceRequest {
  id: string;
  name?: string;
  description?: string;
  category?: string;
  version?: string;
  status?: ServiceStatus;
  sandboxEndpoint?: string;
  productionEndpoint?: string;
  documentationUrl?: string;
}

export interface UpdateServiceResponse {
  success: boolean;
  service?: Service;
  message: string;
  errorCode: ErrorCode;
}

export interface DeleteServiceRequest {
  id: string;
}

export interface DeleteServiceResponse {
  success: boolean;
  message: string;
  errorCode: ErrorCode;
}


// Service implementation interface
export interface ICatalogService {
  CreateService(
    call: GRPCCall<CreateServiceRequest>,
    callback: GRPCCallback<CreateServiceResponse>
  ): void;
  GetAllServices(
    call: GRPCCall<GetAllServicesRequest>,
    callback: GRPCCallback<GetAllServicesResponse>
  ): void;
  GetServiceById(
    call: GRPCCall<GetServiceByIdRequest>,
    callback: GRPCCallback<GetServiceByIdResponse>
  ): void;
  UpdateService(
    call: GRPCCall<UpdateServiceRequest>,
    callback: GRPCCallback<UpdateServiceResponse>
  ): void;
  DeleteService(
    call: GRPCCall<DeleteServiceRequest>,
    callback: GRPCCallback<DeleteServiceResponse>
  ): void;
}