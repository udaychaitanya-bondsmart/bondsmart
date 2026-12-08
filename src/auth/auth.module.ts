import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Session } from '../sessions/entities/session.entity.js';
import { JwtStrategy } from './strategies/jwt.strategy.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';

@Module({
  imports: [
    PassportModule,
    TypeOrmModule.forFeature([Session]),
  ],

  providers: [JwtStrategy,JwtAuthGuard],
})
export class AuthModule {}