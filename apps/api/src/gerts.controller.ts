import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from './auth.guard';
import type { AuthenticatedRequest } from './auth.guard';
import { GertsService } from './gerts.service';

@Controller()
export class GertsController {
  constructor(private readonly gertsService: GertsService) {}

  @Get()
  health() {
    return {
      name: 'GERTS API',
      status: 'ok',
    };
  }

  @Get('public/results')
  getPublicResults() {
    return this.gertsService.getPublicResults();
  }

  @Get('verify/:receiptHash')
  verifyReceipt(@Param('receiptHash') receiptHash: string) {
    return this.gertsService.verifyReceipt(receiptHash);
  }

  @UseGuards(AuthGuard)
  @Get('stations')
  getStations() {
    return this.gertsService.getStations();
  }

  @UseGuards(AuthGuard)
  @Get('submissions')
  getSubmissions() {
    return this.gertsService.getSubmissions();
  }

  @UseGuards(AuthGuard)
  @Get('submissions/:id')
  getSubmission(@Param('id') id: string) {
    return this.gertsService.getSubmission(id);
  }

  @UseGuards(AuthGuard)
  @Post('submissions')
  createSubmission(
    @Req() request: AuthenticatedRequest,
    @Body() body: Record<string, unknown>,
  ) {
    return this.gertsService.createSubmission(request.user, body);
  }

  @UseGuards(AuthGuard)
  @Post('submissions/:id/evidence')
  attachEvidence(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.gertsService.attachEvidence(request.user, id, body);
  }

  @UseGuards(AuthGuard)
  @Post('submissions/:id/finalize')
  finalizeSubmission(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ) {
    return this.gertsService.finalizeSubmission(request.user, id);
  }

  @UseGuards(AuthGuard)
  @Post('submissions/:id/verify')
  verifySubmission(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.gertsService.verifySubmission(request.user, id, body);
  }

  @UseGuards(AuthGuard)
  @Post('submissions/:id/publish')
  publishSubmission(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.gertsService.publishSubmission(request.user, id, body);
  }

  @UseGuards(AuthGuard)
  @Get('dashboard/metrics')
  getDashboardMetrics() {
    return this.gertsService.getDashboardMetrics();
  }

  @UseGuards(AuthGuard)
  @Get('audit/logs')
  getAuditLogs() {
    return this.gertsService.getAuditLogs();
  }
}
