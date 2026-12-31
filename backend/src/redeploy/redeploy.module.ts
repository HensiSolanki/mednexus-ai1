import { Module } from '@nestjs/common';
import { RedeployController } from './redeploy.controller';
import { RedeployService } from './redeploy.service';

@Module({
  controllers: [RedeployController],
  providers: [RedeployService],
})
export class RedeployModule {}
