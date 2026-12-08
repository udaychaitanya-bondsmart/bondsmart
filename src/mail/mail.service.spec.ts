
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { MailService } from './mail.service.js';

describe('MailService', () => {
  let service: MailService;

  const mockConfigService = {
    get: (key: string) => {
      const config = {
        MAIL_HOST: 'smtp.gmail.com',
        MAIL_PORT: '587',
        MAIL_SECURE: 'false',
        MAIL_USER: 'test@gmail.com',
        MAIL_PASSWORD: 'test-password',
        MAIL_FROM: 'test@gmail.com',
      };

      return config[key];
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MailService,
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<MailService>(MailService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
