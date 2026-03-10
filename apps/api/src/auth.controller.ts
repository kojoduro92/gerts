import { Body, Controller, Post } from '@nestjs/common';
import { GertsService } from './gerts.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly gertsService: GertsService) {}

  @Post('login')
  login(@Body() body: Record<string, unknown>) {
    return this.gertsService.authenticate(
      typeof body.email === 'string' ? body.email : '',
      typeof body.password === 'string' ? body.password : '',
    );
  }
}
