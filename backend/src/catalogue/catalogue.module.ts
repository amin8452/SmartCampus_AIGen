import { AuthModule } from "../auth/auth.module.js";
import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { CatalogueController } from './catalogue.controller.js';
import { CatalogueService } from './catalogue.service.js';

@Module({ imports: [PrismaModule,AuthModule], controllers: [CatalogueController], providers: [CatalogueService] })
export class CatalogueModule {}
