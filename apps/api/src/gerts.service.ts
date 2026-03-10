import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { createHash, randomUUID } from 'crypto';
import { sign } from 'jsonwebtoken';
import { getJwtSecret } from './auth.guard';
import { StateService } from './state.service';
import {
  AppState,
  AuditLogRecord,
  AuthPayload,
  Role,
  SubmissionRecord,
  SubmissionStatus,
} from './types';

@Injectable()
export class GertsService {
  constructor(private readonly stateService: StateService) {}

  authenticate(email: string, password: string) {
    const user = this.state.users.find(
      (record) => record.email === email && record.password === password,
    );

    if (!user) {
      throw new ForbiddenException('Invalid email or password');
    }

    const payload: AuthPayload = {
      sub: user.id,
      role: user.role,
      name: user.name,
      email: user.email,
    };

    return {
      accessToken: sign(payload, getJwtSecret(), { expiresIn: '8h' }),
      user: payload,
    };
  }

  getStations() {
    return this.state.stations;
  }

  getSubmissions() {
    return this.state.submissions
      .slice()
      .sort(
        (left, right) =>
          Date.parse(right.updatedAt) - Date.parse(left.updatedAt),
      );
  }

  getSubmission(submissionId: string) {
    return this.findSubmission(submissionId);
  }

  createSubmission(user: AuthPayload, payload: Record<string, unknown>) {
    this.requireRoles(user, ['field_officer', 'admin']);

    const stationCode = stringField(payload.stationCode, 'stationCode');
    const station = this.state.stations.find(
      (record) => record.code === stationCode,
    );
    if (!station) {
      throw new NotFoundException('Polling station not found');
    }

    const totals = {
      candidateA: numberField(payload.candidateA, 'candidateA'),
      candidateB: numberField(payload.candidateB, 'candidateB'),
      candidateC: numberField(payload.candidateC, 'candidateC'),
      invalidVotes: numberField(payload.invalidVotes, 'invalidVotes'),
      turnout: numberField(payload.turnout, 'turnout'),
    };

    if (totals.turnout <= 0) {
      throw new BadRequestException('Turnout must be greater than zero');
    }

    const notes = typeof payload.notes === 'string' ? payload.notes : '';
    const now = new Date().toISOString();

    const submission: SubmissionRecord = {
      id: randomUUID(),
      electionName:
        typeof payload.electionName === 'string'
          ? payload.electionName
          : 'Ghana General Election 2026',
      stationCode: station.code,
      stationName: station.name,
      region: station.region,
      constituency: station.constituency,
      submittedBy: user.sub,
      status: 'submitted',
      notes,
      totals,
      evidence: [],
      createdAt: now,
      updatedAt: now,
    };

    this.patchState({
      ...this.state,
      submissions: [submission, ...this.state.submissions],
      auditLogs: [
        this.buildLog(
          user,
          'submission.created',
          submission.id,
          `${station.code} totals recorded.`,
        ),
        ...this.state.auditLogs,
      ],
    });

    return submission;
  }

  attachEvidence(
    user: AuthPayload,
    submissionId: string,
    payload: Record<string, unknown>,
  ) {
    this.requireRoles(user, ['field_officer', 'admin']);
    const submission = this.findSubmission(submissionId);

    const fileName = stringField(payload.fileName, 'fileName');
    const mimeType = stringField(payload.mimeType, 'mimeType');
    const dataUrl = stringField(payload.dataUrl, 'dataUrl');

    const evidence = {
      id: randomUUID(),
      fileName,
      mimeType,
      size: dataUrl.length,
      hashSha256: this.hashValue(dataUrl),
      dataUrl,
      uploadedAt: new Date().toISOString(),
    };

    submission.evidence.unshift(evidence);
    submission.updatedAt = new Date().toISOString();

    this.patchState({
      ...this.state,
      submissions: this.replaceSubmission(submission),
      auditLogs: [
        this.buildLog(
          user,
          'evidence.attached',
          submission.id,
          `${fileName} hashed as ${evidence.hashSha256.slice(0, 16)}...`,
        ),
        ...this.state.auditLogs,
      ],
    });

    return evidence;
  }

  finalizeSubmission(user: AuthPayload, submissionId: string) {
    this.requireRoles(user, ['field_officer', 'admin']);
    const submission = this.findSubmission(submissionId);

    if (submission.evidence.length === 0) {
      throw new BadRequestException(
        'Attach at least one evidence file before finalizing',
      );
    }

    submission.receiptHash = this.hashValue(
      JSON.stringify({
        id: submission.id,
        stationCode: submission.stationCode,
        totals: submission.totals,
        evidenceHashes: submission.evidence.map((record) => record.hashSha256),
      }),
    );
    submission.anchorRef = `anchor-${submission.receiptHash.slice(0, 16)}`;
    submission.updatedAt = new Date().toISOString();

    this.patchState({
      ...this.state,
      submissions: this.replaceSubmission(submission),
      auditLogs: [
        this.buildLog(
          user,
          'submission.finalized',
          submission.id,
          `Receipt ${submission.receiptHash.slice(0, 18)} anchored as ${submission.anchorRef}.`,
        ),
        ...this.state.auditLogs,
      ],
    });

    return submission;
  }

  verifySubmission(
    user: AuthPayload,
    submissionId: string,
    payload: Record<string, unknown>,
  ) {
    this.requireRoles(user, ['verifier', 'admin']);
    const submission = this.findSubmission(submissionId);
    const decision = stringField(payload.decision, 'decision');

    if (decision !== 'verified' && decision !== 'rejected') {
      throw new BadRequestException(
        'decision must be "verified" or "rejected"',
      );
    }

    submission.verification = {
      decision,
      remarks:
        typeof payload.remarks === 'string'
          ? payload.remarks
          : decision === 'verified'
            ? 'Verified against evidence and receipt.'
            : 'Rejected during desk review.',
      verifiedBy: user.sub,
      verifiedAt: new Date().toISOString(),
    };
    submission.status = decision === 'verified' ? 'verified' : 'rejected';
    submission.updatedAt = submission.verification.verifiedAt;

    this.patchState({
      ...this.state,
      submissions: this.replaceSubmission(submission),
      auditLogs: [
        this.buildLog(
          user,
          `submission.${decision}`,
          submission.id,
          submission.verification.remarks,
        ),
        ...this.state.auditLogs,
      ],
    });

    return submission;
  }

  publishSubmission(
    user: AuthPayload,
    submissionId: string,
    payload: Record<string, unknown>,
  ) {
    this.requireRoles(user, ['admin']);
    const submission = this.findSubmission(submissionId);

    if (submission.status !== 'verified') {
      throw new BadRequestException(
        'Only verified submissions can be published',
      );
    }

    const scopeValue =
      typeof payload.scope === 'string' && payload.scope === 'final'
        ? 'final'
        : 'provisional';

    submission.status = 'published';
    submission.publishedScope = scopeValue;
    submission.publishedAt = new Date().toISOString();
    submission.updatedAt = submission.publishedAt;

    this.patchState({
      ...this.state,
      submissions: this.replaceSubmission(submission),
      auditLogs: [
        this.buildLog(
          user,
          'submission.published',
          submission.id,
          `Published as ${scopeValue}.`,
        ),
        ...this.state.auditLogs,
      ],
    });

    return submission;
  }

  getPublicResults() {
    const publishedResults = this.state.submissions
      .filter((record) => record.status === 'published')
      .sort((left, right) => left.stationCode.localeCompare(right.stationCode));

    const totalStations = this.state.stations.length;
    const publishedStations = publishedResults.length;
    const totalTurnout = publishedResults.reduce(
      (sum, record) => sum + record.totals.turnout,
      0,
    );
    const verificationRate = totalStations
      ? Math.round((publishedStations / totalStations) * 100)
      : 0;

    const regionStats = this.state.stations
      .map((station) => station.region)
      .filter(unique)
      .map((region) => {
        const stationCount = this.state.stations.filter(
          (record) => record.region === region,
        ).length;
        const publishedCount = publishedResults.filter(
          (record) => record.region === region,
        ).length;
        const turnout = publishedResults
          .filter((record) => record.region === region)
          .reduce((sum, record) => sum + record.totals.turnout, 0);
        return {
          region,
          stationCount,
          publishedCount,
          turnout,
          progress: stationCount
            ? Math.round((publishedCount / stationCount) * 100)
            : 0,
        };
      });

    return {
      summary: {
        totalStations,
        publishedStations,
        totalTurnout,
        verificationRate,
        receiptCount: publishedResults.filter((record) =>
          Boolean(record.receiptHash),
        ).length,
      },
      regionStats,
      publishedResults,
      recentReceipts: publishedResults
        .map((record) => ({
          stationCode: record.stationCode,
          receiptHash: record.receiptHash,
        }))
        .filter((record) => Boolean(record.receiptHash))
        .slice(0, 5),
    };
  }

  getDashboardMetrics() {
    const submissions = this.getSubmissions();
    const pendingSubmissions = submissions.filter(
      (record) => record.status === 'submitted',
    );
    const verifiedSubmissions = submissions.filter(
      (record) => record.status === 'verified',
    );
    const publishedSubmissions = submissions.filter(
      (record) => record.status === 'published',
    );
    const anomalyFlags = submissions
      .filter(
        (record) =>
          record.totals.turnout > 700 || record.totals.invalidVotes > 10,
      )
      .map((record) => ({
        submissionId: record.id,
        stationCode: record.stationCode,
        label:
          record.totals.turnout > 700
            ? 'High turnout spike'
            : 'Invalid ballots above threshold',
        status: record.status,
      }))
      .slice(0, 4);

    return {
      kpis: [
        { label: 'Pending review', value: pendingSubmissions.length },
        { label: 'Verified queue', value: verifiedSubmissions.length },
        { label: 'Published stations', value: publishedSubmissions.length },
        { label: 'Audit entries', value: this.state.auditLogs.length },
      ],
      statusBreakdown: [
        statusCount('submitted', submissions),
        statusCount('verified', submissions),
        statusCount('published', submissions),
        statusCount('rejected', submissions),
      ],
      pendingSubmissions: pendingSubmissions.slice(0, 6),
      verifiedSubmissions: verifiedSubmissions.slice(0, 6),
      anomalyFlags,
      recentAudit: this.state.auditLogs.slice(0, 8),
    };
  }

  getAuditLogs() {
    return this.state.auditLogs;
  }

  verifyReceipt(receiptHash: string) {
    const submission = this.state.submissions.find(
      (record) => record.receiptHash === receiptHash,
    );

    if (!submission) {
      throw new NotFoundException('Receipt not found');
    }

    return {
      submissionId: submission.id,
      stationCode: submission.stationCode,
      status: submission.status,
      receiptHash: submission.receiptHash,
      anchorRef: submission.anchorRef,
      verifiedAt: submission.verification?.verifiedAt,
      totals: submission.totals,
    };
  }

  private get state(): AppState {
    return this.stateService.getState();
  }

  private patchState(nextState: AppState) {
    this.stateService.saveState(nextState);
  }

  private findSubmission(submissionId: string) {
    const submission = this.state.submissions.find(
      (record) => record.id === submissionId,
    );
    if (!submission) {
      throw new NotFoundException('Submission not found');
    }
    return structuredClone(submission);
  }

  private replaceSubmission(updated: SubmissionRecord) {
    return this.state.submissions.map((record) =>
      record.id === updated.id ? updated : record,
    );
  }

  private buildLog(
    user: AuthPayload,
    action: string,
    entityId: string,
    details: string,
  ): AuditLogRecord {
    return {
      id: randomUUID(),
      actorId: user.sub,
      actorName: user.name,
      action,
      entity: 'submission',
      entityId,
      timestamp: new Date().toISOString(),
      details,
    };
  }

  private hashValue(value: string) {
    return createHash('sha256').update(value).digest('hex');
  }

  private requireRoles(user: AuthPayload, roles: Role[]) {
    if (!roles.includes(user.role)) {
      throw new ForbiddenException(`Requires one of: ${roles.join(', ')}`);
    }
  }
}

function statusCount(
  status: SubmissionStatus,
  submissions: SubmissionRecord[],
) {
  return {
    status,
    count: submissions.filter((record) => record.status === status).length,
  };
}

function unique(value: string, index: number, input: string[]) {
  return input.indexOf(value) === index;
}

function stringField(value: unknown, fieldName: string) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new BadRequestException(`${fieldName} must be a non-empty string`);
  }
  return value.trim();
}

function numberField(value: unknown, fieldName: string) {
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new BadRequestException(`${fieldName} must be a valid number`);
  }
  return parsed;
}
