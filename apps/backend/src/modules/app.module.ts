import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DataServicesModule } from './data-services.module';
import { AuthModule } from './auth.module';
import { UserModule } from './user.module';
import { PetModule } from './pet.module';
import { GeolocationModule } from './geolocation.module';
import { StorageModule } from './storage.module';
import { CommunityModule } from './community.module';
import { ChatModule } from './chat.module';
import { FollowUpModule } from './follow-up.module';
import { HealthController } from '../infra/controllers/health.controller';
import { ReportModule } from './report.module';
import { ModerationModule } from './moderation.module';
import { AdminModule } from './admin.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DataServicesModule,
    PetModule,
    UserModule,
    AuthModule,
    GeolocationModule,
    StorageModule,
    ModerationModule,
    CommunityModule,
    ChatModule,
    FollowUpModule,
    ReportModule,
    AdminModule,
  ],
  controllers: [HealthController],
  providers: [],
})
export class AppModule {}
