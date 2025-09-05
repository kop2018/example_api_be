import { Body, Controller, Get, Post } from '@nestjs/common';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Post()
  getHello(@Body() data: any) {
    return this.appService.getPrepare(data.fromAddress, data.instructions);
  }

  @Post('quote')
  getQuote(@Body() data: any) {
    return this.appService.getQuote(data.authorization, data.instructions, data.fromAddress);
  }

  @Post('build')
  build(@Body() data: any) {
    return this.appService.buildInstructions(data.args);
  }

  @Post('compose')
  compose(@Body() data: any) {
    return this.appService.composeInstructions(data);
  }
}
