import prisma from "../config/database";
import kafkaProducer from "../kafka/producer";
import {
  GRPCCall,
  GRPCCallback,
  CreateServiceRequest,
  CreateServiceResponse,
  GetAllServicesRequest,
  GetAllServicesResponse,
  GetServiceByIdRequest,
  GetServiceByIdResponse,
  UpdateServiceRequest,
  UpdateServiceResponse,
  DeleteServiceRequest,
  DeleteServiceResponse,
  ErrorCode,
  ServiceStatus,
} from "../types/catalog";

const validateRequired = (fields: Record<string, any>, required: string[]) => {
  const missing = required.filter((field) => !fields[field]);
  if (missing.length > 0) {
    throw new Error(`Missing required fields: ${missing.join(", ")}`);
  }
};

const CreateService = async (
  call: GRPCCall<CreateServiceRequest>,
  callback: GRPCCallback<CreateServiceResponse>
) => {
  try {
    console.log("CreateService called with", call.request);

    const {
      name,
      description,
      category,
      version,
      status,
      sandboxEndpoint,
      productionEndpoint,
      documentationUrl,
    } = call.request;

    validateRequired(
      {
        name,
        description,
        category,
        version,
        sandboxEndpoint,
        productionEndpoint,
      },
      [
        "name",
        "description",
        "category",
        "version",
        "sandboxEndpoint",
        "productionEndpoint",
      ]
    );

    const statusString =
      status !== undefined ? ServiceStatus[status] : "ACTIVE";

    const service = await prisma.service.create({
      data: {
        name,
        description,
        category,
        version,
        status: statusString as any,
        sandboxEndpoint,
        productionEndpoint,
        documentationUrl,
      },
    });

    // await kafkaProducer.publishServiceEvent({
    //   type: "service-created",
    //   service,
    //   timestamp: new Date(),
    // });

    callback(null, {
      success: true,
      service: {
        id: service.id,
        name: service.name,
        description: service.description || "",
        category: service.category,
        version: service.version,
        status: ServiceStatus[service.status as keyof typeof ServiceStatus],
        sandboxEndpoint: service.sandboxEndpoint || "",
        productionEndpoint: service.productionEndpoint || "",
        documentationUrl: service.documentationUrl || "",
        createdAt: service.createdAt.toISOString(),
        updatedAt: service.updatedAt.toISOString(),
      },
      message: "Service created successfully",
      errorCode: ErrorCode.NONE,
    });
  } catch (error: any) {
    console.error("CreateService failed", { error: error.message });

    const errorCode = error.message.includes("Unique constraint")
      ? ErrorCode.SERVICE_EXISTS
      : error.message.includes("Missing required fields")
      ? ErrorCode.INVALID_INPUT
      : ErrorCode.INTERNAL_ERROR;

    callback(null, {
      success: false,
      message: error.message,
      errorCode: errorCode,
    });
  }
};

const GetAllServices = async (
  call: GRPCCall<GetAllServicesRequest>,
  callback: GRPCCallback<GetAllServicesResponse>
) => {
  try {
    const { category, status, search } = call.request;

    const where: any = {};
    if (category) where.category = category;
    if (status !== undefined) where.status = ServiceStatus[status];
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ];
    }

    const services = await prisma.service.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    const mappedServices = services.map((service) => ({
      id: service.id,
      name: service.name,
      description: service.description || "",
      category: service.category,
      version: service.version,
      status: ServiceStatus[service.status as keyof typeof ServiceStatus],
      sandboxEndpoint: service.sandboxEndpoint || "",
      productionEndpoint: service.productionEndpoint || "",
      documentationUrl: service.documentationUrl || "",
      createdAt: service.createdAt.toISOString(),
      updatedAt: service.updatedAt.toISOString(),
    }));

    callback(null, {
      success: true,
      services: mappedServices,
      count: mappedServices.length,
      message: "Services retrieved successfully",
      errorCode: ErrorCode.NONE,
    });
  } catch (error: any) {
    console.error("GetAllServices failed", { error: error.message });
    callback(null, {
      success: false,
      services: [],
      count: 0,
      message: error.message,
      errorCode: ErrorCode.INTERNAL_ERROR,
    });
  }
};

const GetServiceById = async (
  call: GRPCCall<GetServiceByIdRequest>,
  callback: GRPCCallback<GetServiceByIdResponse>
) => {
  try {
    const { id } = call.request;

    validateRequired({ id }, ["id"]);

    const service = await prisma.service.findUnique({
      where: { id },
    });

    if (!service) {
      return callback(null, {
        success: false,
        message: "Service not found",
        errorCode: ErrorCode.SERVICE_NOT_FOUND,
      });
    }

    callback(null, {
      success: true,
      service: {
        id: service.id,
        name: service.name,
        description: service.description || "",
        category: service.category,
        version: service.version,
        status: ServiceStatus[service.status as keyof typeof ServiceStatus],
        sandboxEndpoint: service.sandboxEndpoint || "",
        productionEndpoint: service.productionEndpoint || "",
        documentationUrl: service.documentationUrl || "",
        createdAt: service.createdAt.toISOString(),
        updatedAt: service.updatedAt.toISOString(),
      },
      message: "Service retrieved successfully",
      errorCode: ErrorCode.NONE,
    });
  } catch (error: any) {
    console.error("GetServiceById failed", { error: error.message });
    callback(null, {
      success: false,
      message: error.message,
      errorCode: ErrorCode.INTERNAL_ERROR,
    });
  }
};

const UpdateService = async (
  call: GRPCCall<UpdateServiceRequest>,
  callback: GRPCCallback<UpdateServiceResponse>
) => {
  try {
    const { id, ...updateData } = call.request;

    validateRequired({ id }, ["id"]);

    const existingService = await prisma.service.findUnique({
      where: { id },
    });
    if (!existingService) {
      return callback(null, {
        success: false,
        message: "Service not found",
        errorCode: ErrorCode.SERVICE_NOT_FOUND,
      });
    }

    const updateFields: any = {};
    if (updateData.name) updateFields.name = updateData.name;
    if (updateData.description !== undefined)
      updateFields.description = updateData.description;
    if (updateData.category) updateFields.category = updateData.category;
    if (updateData.version) updateFields.version = updateData.version;
    if (updateData.status !== undefined)
      updateFields.status = ServiceStatus[updateData.status];
    if (updateData.sandboxEndpoint)
      updateFields.sandboxEndpoint = updateData.sandboxEndpoint;
    if (updateData.productionEndpoint)
      updateFields.productionEndpoint = updateData.productionEndpoint;
    if (updateData.documentationUrl !== undefined)
      updateFields.documentationUrl = updateData.documentationUrl;

    const service = await prisma.service.update({
      where: { id },
      data: updateFields,
    });

    await kafkaProducer.publishServiceEvent({
      type: "service-updated",
      service,
      timestamp: new Date(),
    });

    callback(null, {
      success: true,
      service: {
        id: service.id,
        name: service.name,
        description: service.description || "",
        category: service.category,
        version: service.version,
        status: ServiceStatus[service.status as keyof typeof ServiceStatus],
        sandboxEndpoint: service.sandboxEndpoint || "",
        productionEndpoint: service.productionEndpoint || "",
        documentationUrl: service.documentationUrl || "",
        createdAt: service.createdAt.toISOString(),
        updatedAt: service.updatedAt.toISOString(),
      },
      message: "Service updated successfully",
      errorCode: ErrorCode.NONE,
    });
  } catch (error: any) {
    console.error("UpdateService failed", { error: error.message });
    callback(null, {
      success: false,
      message: error.message,
      errorCode: ErrorCode.INTERNAL_ERROR,
    });
  }
};

const DeleteService = async (
  call: GRPCCall<DeleteServiceRequest>,
  callback: GRPCCallback<DeleteServiceResponse>
) => {
  try {
    const { id } = call.request;

    validateRequired({ id }, ["id"]);

    const existingService = await prisma.service.findUnique({
      where: { id },
    });
    if (!existingService) {
      return callback(null, {
        success: false,
        message: "Service not found",
        errorCode: ErrorCode.SERVICE_NOT_FOUND,
      });
    }

    const service = await prisma.service.delete({
      where: { id },
    });

    await kafkaProducer.publishServiceEvent({
      type: "service-deleted",
      service,
      timestamp: new Date(),
    });

    callback(null, {
      success: true,
      message: "Service deleted successfully",
      errorCode: ErrorCode.NONE,
    });
  } catch (error: any) {
    console.error("DeleteService failed", { error: error.message });
    callback(null, {
      success: false,
      message: error.message,
      errorCode: ErrorCode.INTERNAL_ERROR,
    });
  }
};


export const catalogService = {
  CreateService,
  GetAllServices,
  GetServiceById,
  UpdateService,
  DeleteService,
};
