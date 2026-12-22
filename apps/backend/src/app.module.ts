import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { SharedModule } from './shared/shared.module';
import { DbModule } from './db/db.module';
import { AuthModule } from './modules/auth/auth.module';
import { AccountModule } from './modules/account/account.module';
import { CreditCardModule } from './modules/credit-card/credit-card.module';

@Module({
  imports: [
    CreditCardModule, AccountModule, AuthModule, DbModule, SharedModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
