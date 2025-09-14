import { Body, Controller, Get, Post } from '@nestjs/common';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Post()
  getHello(@Body() data: any) {
    return this.appService.getPrepare(data.instructions);
  }

  @Post('quote')
  getQuote(@Body() data: any) {
    return this.appService.getQuote(data.authorization, data.instructions);
  }

  @Post('build')
  build(@Body() data: any) {
    return this.appService.buildInstructions();
  }

  @Post('execute')
  execute(@Body() data: any) {
    return this.appService.execute(data.data);
  }

  @Post('prepareAndBuild')
  status(@Body() data: any) {
    return this.appService.buildInstructionsMigrate();
  }
}
