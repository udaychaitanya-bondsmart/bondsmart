import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { OtpRecord } from './entities/otp-record.entity.js';
import { Repository,MoreThan } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import {
  randomInt,
  createHmac,
  timingSafeEqual,
} from 'node:crypto';



@Injectable()
export class OtpService {
  constructor(
    @InjectRepository(OtpRecord)
    private readonly otpRepository: Repository<OtpRecord>,

    private readonly configService: ConfigService,
  ) {}

  generateOtp(): string {
    return randomInt(0, 1000000)
      .toString()
      .padStart(6, '0');
  }

  private hashOtp(
    otp: string,
    userId: number,
    purpose: string,
  ): string {
    const secret = this.configService.get<string>('OTP_SECRET');

    if (!secret) {
      throw new Error('OTP_SECRET is not configured');
    }

    return createHmac('sha256', secret)
      .update(`${userId}:${purpose}:${otp}`)
      .digest('hex');
  }



async createOtpRecord(
  userId: number,
  otp: string,
  purpose: string,
): Promise<void> {
  const now = new Date();

  // Invalidate previous active OTP records
  await this.otpRepository.update(
    {
      userId,
      purpose,
      isVerified: false,
      expiresAt: MoreThan(now),
    },
    {
      expiresAt: now,
    },
  );

  // Hash the new OTP
  const otpHash = this.hashOtp(otp, userId, purpose);

  // Set expiry to 5 minutes
  const expiresAt = new Date(
    Date.now() + 5 * 60 * 1000,
  );

  // Create new OTP record
  const otpRecord = this.otpRepository.create({
    userId,
    otpHash,
    purpose,
    expiresAt,
    isVerified: false,
    attempts: 0,
    createdAt: new Date(),
  });

  // Save in PostgreSQL
  await this.otpRepository.save(otpRecord);
}


async verifyOtp(
  userId: number,
  otp: string,
  purpose: string,
): Promise<boolean> {
  return this.otpRepository.manager.transaction(
    async (manager) => {
      const repository = manager.getRepository(OtpRecord);

      // Find the latest OTP record for this user and purpose
      const otpRecord = await repository.findOne({
        where: {
          userId,
          purpose,
          isVerified: false,
        },
        order: {
          createdAt: 'DESC',
        },
        lock: {
          mode: 'pessimistic_write',
        },
      });

      // No OTP record found
      if (!otpRecord) {
        return false;
      }

      // Check whether OTP has expired
      if (otpRecord.expiresAt.getTime() <= Date.now()) {
        return false;
      }

      // Check maximum attempts
      if (otpRecord.attempts >= 5) {
        return false;
      }

      // Hash the submitted OTP
      const submittedHash = this.hashOtp(
        otp,
        userId,
        purpose,
      );

      // Convert hashes into buffers
      const storedBuffer = Buffer.from(
        otpRecord.otpHash,
        'hex',
      );

      const submittedBuffer = Buffer.from(
        submittedHash,
        'hex',
      );

      // Compare hashes securely
      const isMatch =
        storedBuffer.length === submittedBuffer.length &&
        timingSafeEqual(storedBuffer, submittedBuffer);

      // Incorrect OTP
      if (!isMatch) {
        otpRecord.attempts += 1;

        // Invalidate after 5 failed attempts
        if (otpRecord.attempts >= 5) {
          otpRecord.expiresAt = new Date();
        }

        await repository.save(otpRecord);

        return false;
      }

      // Correct OTP: mark it as verified
      otpRecord.isVerified = true;

      await repository.save(otpRecord);

      return true;
    },
  );
}



}

