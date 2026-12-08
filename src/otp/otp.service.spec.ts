
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { OtpService } from './otp.service.js';
import { OtpRecord } from './entities/otp-record.entity.js';

describe('OtpService', () => {
  let otpService: OtpService;

  const mockRepository = {
    update: vi.fn(),
    create: vi.fn((data: any) => data),
    save: vi.fn(),
  };

  const mockConfigService = {
    get: vi.fn(() => 'test-secret-key-for-otp'),
  };

  beforeEach(() => {
    vi.clearAllMocks();

    otpService = new OtpService(
      mockRepository as any,
      mockConfigService as any,
    );

    mockRepository.save.mockResolvedValue(undefined);
  });

  describe('generateOtp', () => {
    it('should generate a six-digit OTP', () => {
      const otp = otpService.generateOtp();

      expect(otp).toMatch(/^\d{6}$/);
    });

    it('should return OTP as a string', () => {
      const otp = otpService.generateOtp();

      expect(typeof otp).toBe('string');
    });
  });

  describe('createOtpRecord', () => {
    it('should invalidate previous active OTP records', async () => {
      await otpService.createOtpRecord(1, '123456', 'LOGIN');

      expect(mockRepository.update).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 1,
          purpose: 'LOGIN',
          isVerified: false,
        }),
        expect.objectContaining({
          expiresAt: expect.any(Date),
        }),
      );
    });

    it('should create an OTP record with a hashed OTP', async () => {
      await otpService.createOtpRecord(1, '123456', 'LOGIN');

      const createdRecord = mockRepository.create.mock.calls[0][0];

      expect(createdRecord.userId).toBe(1);
      expect(createdRecord.purpose).toBe('LOGIN');
      expect(createdRecord.otpHash).not.toBe('123456');
      expect(createdRecord.otpHash).toHaveLength(64);
    });

    it('should set OTP expiry to approximately five minutes', async () => {
      const before = Date.now();

      await otpService.createOtpRecord(1, '123456', 'LOGIN');

      const after = Date.now();
      const createdRecord = mockRepository.create.mock.calls[0][0];

      const expiryTime = createdRecord.expiresAt.getTime();

      expect(expiryTime).toBeGreaterThanOrEqual(
        before + 5 * 60 * 1000,
      );

      expect(expiryTime).toBeLessThanOrEqual(
        after + 5 * 60 * 1000,
      );
    });

    it('should initialize attempts and verification status', async () => {
      await otpService.createOtpRecord(1, '123456', 'LOGIN');

      const createdRecord = mockRepository.create.mock.calls[0][0];

      expect(createdRecord.attempts).toBe(0);
      expect(createdRecord.isVerified).toBe(false);
    });

    it('should save the OTP record', async () => {
      await otpService.createOtpRecord(1, '123456', 'LOGIN');

      expect(mockRepository.save).toHaveBeenCalledTimes(1);
    });
  });
});
