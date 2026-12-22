import { Module } from '@nestjs/common';
import { DbModule } from '../../db/db.module';
import { AuthController } from './auth.controller';
import { BcryptPasswordCryptoProvider } from './bcrypt-password-crypto.provider';
import { PasswordPrisma } from './password.prisma';
import { UserPrisma } from './user.prisma';

@Module({
  imports: [DbModule],
  controllers: [AuthController],
  providers: [UserPrisma, PasswordPrisma, BcryptPasswordCryptoProvider],
  exports: [UserPrisma, PasswordPrisma, BcryptPasswordCryptoProvider],
})
export class AuthModule {}
