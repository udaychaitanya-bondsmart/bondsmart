import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';

import { UsersService } from '../users/users.service.js';
import { SendOtpDto } from './dto/send-otp.dto.js';

@Injectable()
export class AuthService {
  constructor(private readonly usersService: UsersService) {}

  async sendOtp(dto: SendOtpDto) {
    const email = dto.email.trim().toLowerCase();

    // 1. Validate company email domain
    const allowedDomain =
      email.endsWith('@bondsmart.com') ||
      email.endsWith('@prachay.com');

    if (!allowedDomain) {
      throw new BadRequestException('Company email domain not allowed');
    }

    // 2. Find registered user
    const user = await this.usersService.findByEmail(email);

    if (!user) {
      throw new UnauthorizedException('User is not registered');
    }

    // 3. Check active user
    if (!user.is_active) {
      throw new UnauthorizedException('User account is inactive');
    }

    // OTP generation and email delivery will be integrated next.
    return {
      message: 'User validated successfully. OTP integration pending.',
    };
  }
}