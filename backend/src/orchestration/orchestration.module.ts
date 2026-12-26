import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module.js";
import { AuthModule } from "../auth/auth.module.js";
import { AiModule } from "../ai/ai.module.js";
import { OrchestrationController } from "./orchestration.controller.js";
import { OrchestrationService } from "./orchestration.service.js";
@Module({imports:[PrismaModule,AuthModule,AiModule],controllers:[OrchestrationController],providers:[OrchestrationService],exports:[OrchestrationService]})
export class OrchestrationModule {}
