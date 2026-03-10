import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { GertsController } from './gerts.controller';
import { GertsService } from './gerts.service';
import { StateService } from './state.service';

@Module({
  imports: [],
  controllers: [AuthController, GertsController],
  providers: [GertsService, StateService],
})
export class AppModule {}
