import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';

import { Session } from './entities/session.entity.js';
import { SessionsService } from './sessions.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Session]),
    JwtModule.register({}),
  ],
  providers: [SessionsService],
  exports: [SessionsService],
})
export class SessionsModule {}