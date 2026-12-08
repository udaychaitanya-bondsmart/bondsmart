import { Module } from '@nestjs/common';
import { OtpService } from './otp.service.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OtpRecord } from './entities/otp-record.entity.js';
import { OtpController } from './otp.controller.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([OtpRecord]),
  ],
  providers: [OtpService],
  exports: [OtpService],
  controllers: [OtpController],
})
export class OtpModule {}
