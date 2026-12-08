import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomBytes, createHash } from 'node:crypto';

import { Session } from './entities/session.entity.js';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { TokenResponse } from './interfaces/token-response.interface.js';

@Injectable()
export class SessionsService {
  constructor(
  @InjectRepository(Session)
  private readonly sessionRepository: Repository<Session>,

  private readonly jwtService: JwtService,

  private readonly configService: ConfigService,
) {}
private async generateTokens(
  userId: number,
  sessionId: number,
): Promise<TokenResponse> {

  const payload = {
    sub: userId,
    sessionId: sessionId,
  };
  

  const accessToken = await this.jwtService.signAsync(
    payload,
    {
      secret: this.configService.getOrThrow<string>(
        'JWT_ACCESS_SECRET',
      ),
      expiresIn: this.configService.getOrThrow<string>(
  'JWT_ACCESS_EXPIRY',
) as '15m',
    },
  );

  const refreshToken = await this.jwtService.signAsync(
    payload,
    {
      secret: this.configService.getOrThrow<string>(
        'JWT_REFRESH_SECRET',
      ),
      expiresIn: this.configService.getOrThrow<string>(
  'JWT_REFRESH_EXPIRY',
) as '7d',
    },
  );

  return {
    accessToken,
    refreshToken,
  };
}
async createSession(userId: number): Promise<TokenResponse> {

  const session = this.sessionRepository.create({
    userId: userId,
    refreshTokenHash: randomBytes(32).toString('hex'),
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    isRevoked: false,
    lastUsedAt: null,
    
  });

  const savedSession = await this.sessionRepository.save(session);
  const tokens = await this.generateTokens(
  userId,
  savedSession.id,
);
const refreshTokenHash = createHash('sha256')
  .update(tokens.refreshToken)
  .digest('hex');

  savedSession.refreshTokenHash = refreshTokenHash;

await this.sessionRepository.save(savedSession);
return {
  accessToken: tokens.accessToken,
  refreshToken: tokens.refreshToken,
};

}
async refreshSession(refreshToken: string): Promise<TokenResponse> {

  const payload = await this.jwtService.verifyAsync(
    refreshToken,
    {
      secret: this.configService.getOrThrow<string>(
        'JWT_REFRESH_SECRET',
      ),
    },
  );
  const session = await this.sessionRepository.findOne({
  where: {
    id: payload.sessionId,
  },
});
if (!session) {
  throw new UnauthorizedException('Session not found');
}
if (session.userId !== payload.sub) {
  throw new UnauthorizedException('Invalid session user');
}

if (session.isRevoked) {
  throw new UnauthorizedException('Session has been revoked');
}

if (session.expiresAt < new Date()) {
  throw new UnauthorizedException('Session has expired');
}
const incomingTokenHash = createHash('sha256')
  .update(refreshToken)
  .digest('hex');


if (incomingTokenHash !== session.refreshTokenHash) {
  throw new UnauthorizedException('Invalid refresh token');
  
}
const tokens = await this.generateTokens(
  payload.sub,
  session.id,
);
const newRefreshTokenHash = createHash('sha256')
  .update(tokens.refreshToken)
  .digest('hex');

session.refreshTokenHash = newRefreshTokenHash;
session.lastUsedAt = new Date();

await this.sessionRepository.save(session);
  return {
  accessToken: tokens.accessToken,
  refreshToken: tokens.refreshToken,
};

}
async revokeSession(sessionId: number): Promise<void> {

  const session = await this.sessionRepository.findOne({
    where: {
      id: sessionId,
    },
  });

  if (!session) {
    throw new UnauthorizedException('Session not found');
  }

  session.isRevoked = true;

  await this.sessionRepository.save(session);
}


  
  }

