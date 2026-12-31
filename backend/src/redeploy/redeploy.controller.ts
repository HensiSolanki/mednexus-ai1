import { Controller, HttpException, Post } from '@nestjs/common';
import { RedeployService } from './redeploy.service';

@Controller('redeploy')
export class RedeployController {
  constructor(private readonly redeploy: RedeployService) {}

  @Post()
  async redeployApi() {
    const result = await this.redeploy.trigger();
    if (result.ok === false) {
      throw new HttpException({ message: result.message }, result.status);
    }
    return { message: result.message };
  }
}
