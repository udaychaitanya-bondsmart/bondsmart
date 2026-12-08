
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  BadRequestException,
  Post,
} from '@nestjs/common';

import { OtpService } from './otp.service.js';

@Controller('otp')
export class OtpController {
  constructor(private readonly otpService: OtpService) {}

  // Generate OTP
  @Post('generate')
  async generateOtp(
    @Body() body: {
      userId: number;
      purpose: string;
    },
  ) {
    const { userId, purpose } = body;

    if (!Number.isInteger(userId) || userId <= 0 || !purpose?.trim()) {
      throw new BadRequestException(
        'Valid userId and purpose are required',
      );
    }

    const otp = this.otpService.generateOtp();

    await this.otpService.createOtpRecord(
      userId,
      otp,
      purpose,
    );

    // Development/testing only
    if (process.env.NODE_ENV !== 'production') {
      return {
        success: true,
        message: 'OTP generated successfully',
        otp,
      };
    }

    return {
      success: true,
      message: 'OTP generated successfully',
    };
  }

  // Verify OTP
  @Post('verify')
  @HttpCode(HttpStatus.OK)
  async verifyOtp(
    @Body() body: {
      userId: number;
      otp: string;
      purpose: string;
    },
  ) {
    const { userId, otp, purpose } = body;

    if (
      !Number.isInteger(userId) ||
      userId <= 0 ||
      !/^\d{6}$/.test(otp ?? '') ||
      !purpose?.trim()
    ) {
      throw new BadRequestException(
        'Valid userId, six-digit OTP and purpose are required',
      );
    }

    const isVerified = await this.otpService.verifyOtp(
      userId,
      otp,
      purpose,
    );

    return {
      success: isVerified,
      message: isVerified
        ? 'OTP verified successfully'
        : 'Invalid or expired OTP',
    };
  }
}
