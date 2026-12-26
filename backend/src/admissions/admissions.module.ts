import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { AdmissionsController } from './admissions.controller.js';
@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [AdmissionsController],
})
export class AdmissionsModule {}
