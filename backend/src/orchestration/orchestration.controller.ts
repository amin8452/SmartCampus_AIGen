import { Controller, Get, Post, Body, BadRequestException, UseGuards } from "@nestjs/common";
import { OrchestrationService } from "./orchestration.service.js";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard.js";
import { RolesGuard } from "../auth/guards/roles.guard.js";
import { Roles } from "../auth/decorators/roles.decorator.js";
@Controller("agent")
export class OrchestrationController {
 constructor(private readonly agent:OrchestrationService){}
 @Get("tools")
 @UseGuards(JwtAuthGuard,RolesGuard)
 @Roles("RESPONSABLE","ADMIN")
 tools(){return this.agent.config();}
 @Post("orientation")
 orientation(@Body() raw:Record<string,unknown>){
   const keys = ["diplome", "niveau", "domaine", "objectifs"];
   if (!raw || typeof raw !== 'object' || Array.isArray(raw) || Object.keys(raw).some(k=>!keys.includes(k)))
     throw new BadRequestException("Profil invalide : seuls les champs académiques sont autorisés");
   const profile:Record<string,string>={};
   for(const key of keys){
     const v=raw?.[key];if(v!==undefined&&(typeof v!=="string"||v.length>500)) throw new BadRequestException("Profil invalide");
     if(typeof v==="string") profile[key]=v;
   }
   return this.agent.orientation(profile);
 }
}
