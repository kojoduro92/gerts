import { Injectable } from '@nestjs/common';
import { createHash } from 'crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import {
  AppState,
  AuditLogRecord,
  StationRecord,
  SubmissionRecord,
  UserRecord,
} from './types';

const STATE_FILE = 'demo-state.json';

@Injectable()
export class StateService {
  private state: AppState;
  private statePath: string;

  constructor() {
    this.statePath = this.resolveStatePath();
    this.state = this.loadState();
  }

  getState(): AppState {
    return this.state;
  }

  saveState(nextState: AppState) {
    this.state = nextState;
    mkdirSync(dirname(this.statePath), { recursive: true });
    writeFileSync(this.statePath, JSON.stringify(this.state, null, 2));
  }

  private loadState() {
    if (!existsSync(this.statePath)) {
      const seed = createSeedState();
      this.saveState(seed);
      return seed;
    }

    return JSON.parse(readFileSync(this.statePath, 'utf-8')) as AppState;
  }

  private resolveStatePath() {
    const cwd = process.cwd();
    const cwdDataPath = join(cwd, 'data', STATE_FILE);
    const repoDataPath = cwd.endsWith(join('apps', 'api'))
      ? cwdDataPath
      : join(cwd, 'apps', 'api', 'data', STATE_FILE);

    return cwd.endsWith(join('apps', 'api')) ? cwdDataPath : repoDataPath;
  }
}

function createSeedState(): AppState {
  const users: UserRecord[] = [
    {
      id: 'usr-admin',
      name: 'Ama Mensah',
      email: 'admin@gerts.local',
      password: 'Admin123!',
      role: 'admin',
      region: 'Greater Accra',
    },
    {
      id: 'usr-verifier',
      name: 'Kojo Asante',
      email: 'verifier@gerts.local',
      password: 'Verify123!',
      role: 'verifier',
      region: 'Eastern',
    },
    {
      id: 'usr-auditor',
      name: 'Abena Ofori',
      email: 'auditor@gerts.local',
      password: 'Audit123!',
      role: 'auditor',
      region: 'Ashanti',
    },
    {
      id: 'usr-officer-1',
      name: 'Yaw Owusu',
      email: 'officer1@gerts.local',
      password: 'Officer123!',
      role: 'field_officer',
      region: 'Volta',
    },
  ];

  const stationRows: Array<[string, string, string, string, number]> = [
    ['PS-EA-001', 'Adenta Basic School', 'Eastern', 'New Juaben', 520],
    ['PS-EA-002', 'Koforidua Methodist', 'Eastern', 'New Juaben', 610],
    ['PS-AC-003', 'Madina Cluster', 'Greater Accra', 'Adentan', 700],
    ['PS-AC-004', 'Tema Community 8', 'Greater Accra', 'Tema Central', 640],
    ['PS-AS-005', 'Kumasi Bantama', 'Ashanti', 'Bantama', 810],
    ['PS-AS-006', 'Ejisu Market', 'Ashanti', 'Ejisu', 720],
    ['PS-VO-007', 'Ho Civic Centre', 'Volta', 'Ho Central', 590],
    ['PS-VO-008', 'Sogakope E.P.', 'Volta', 'South Tongu', 660],
    ['PS-NO-009', 'Tamale JHS', 'Northern', 'Tamale South', 830],
    ['PS-NO-010', 'Yendi Model School', 'Northern', 'Yendi', 690],
    ['PS-CE-011', 'Cape Coast Metro', 'Central', 'Cape Coast North', 610],
    ['PS-CE-012', 'Kasoa Annex', 'Central', 'Awutu Senya East', 780],
  ];

  const stations: StationRecord[] = stationRows.map(
    ([code, name, region, constituency, registeredVoters], index) => ({
      id: `st-${index + 1}`,
      code,
      name,
      region,
      constituency,
      registeredVoters,
    }),
  );

  const submissions: SubmissionRecord[] = stations
    .slice(0, 7)
    .map((station, index) => {
      const totals = {
        candidateA: 120 + index * 13,
        candidateB: 135 + index * 9,
        candidateC: 48 + index * 3,
        invalidVotes: index % 3,
        turnout: 320 + index * 26,
      };
      const createdAt = new Date(
        Date.UTC(2026, 2, 10, 7, 30 + index * 4),
      ).toISOString();
      const receiptHash = hashValue(
        `${station.code}|${JSON.stringify(totals)}|${createdAt}`,
      );
      const status =
        index < 5 ? 'published' : index === 5 ? 'verified' : 'submitted';

      return {
        id: `sub-${index + 1}`,
        electionName: 'Ghana General Election 2026',
        stationCode: station.code,
        stationName: station.name,
        region: station.region,
        constituency: station.constituency,
        submittedBy: 'usr-officer-1',
        status,
        notes:
          index % 2 === 0
            ? 'Signed pink sheet uploaded.'
            : 'Awaiting final cross-check.',
        totals,
        evidence: [
          {
            id: `ev-${index + 1}`,
            fileName: `${station.code.toLowerCase()}-sheet.jpg`,
            mimeType: 'image/jpeg',
            size: 1024 + index * 77,
            hashSha256: hashValue(`evidence|${station.code}|${index}`),
            uploadedAt: createdAt,
          },
        ],
        receiptHash,
        anchorRef: `anchor-${receiptHash.slice(0, 12)}`,
        verification:
          status === 'submitted'
            ? undefined
            : {
                decision: 'verified',
                remarks: 'Hash and totals validated against uploaded evidence.',
                verifiedBy: 'usr-verifier',
                verifiedAt: new Date(
                  Date.UTC(2026, 2, 10, 9, 0 + index * 3),
                ).toISOString(),
              },
        publishedAt:
          status === 'published'
            ? new Date(Date.UTC(2026, 2, 10, 10, 20 + index * 5)).toISOString()
            : undefined,
        publishedScope: status === 'published' ? 'provisional' : undefined,
        createdAt,
        updatedAt:
          status === 'published'
            ? new Date(Date.UTC(2026, 2, 10, 10, 20 + index * 5)).toISOString()
            : createdAt,
      };
    });

  const auditLogs: AuditLogRecord[] = submissions.flatMap(
    (submission, index) => {
      const seedLogs: AuditLogRecord[] = [
        buildLog({
          actorId: 'usr-officer-1',
          actorName: 'Yaw Owusu',
          action: 'submission.created',
          entityId: submission.id,
          timestamp: submission.createdAt,
          details: `${submission.stationCode} submitted with turnout ${submission.totals.turnout}.`,
        }),
      ];

      if (submission.evidence.length > 0) {
        seedLogs.push(
          buildLog({
            actorId: 'usr-officer-1',
            actorName: 'Yaw Owusu',
            action: 'evidence.attached',
            entityId: submission.id,
            timestamp: new Date(
              Date.parse(submission.createdAt) + 60_000,
            ).toISOString(),
            details: `Evidence hash ${submission.evidence[0].hashSha256.slice(0, 16)} attached.`,
          }),
        );
      }

      if (submission.verification) {
        seedLogs.push(
          buildLog({
            actorId: 'usr-verifier',
            actorName: 'Kojo Asante',
            action: 'submission.verified',
            entityId: submission.id,
            timestamp: submission.verification.verifiedAt,
            details: submission.verification.remarks,
          }),
        );
      }

      if (submission.status === 'published' && submission.publishedAt) {
        seedLogs.push(
          buildLog({
            actorId: 'usr-admin',
            actorName: 'Ama Mensah',
            action: 'submission.published',
            entityId: submission.id,
            timestamp: submission.publishedAt,
            details: `Published as ${submission.publishedScope}.`,
          }),
        );
      }

      if (index === submissions.length - 1) {
        seedLogs.push(
          buildLog({
            actorId: 'usr-auditor',
            actorName: 'Abena Ofori',
            action: 'audit.snapshot.exported',
            entityId: 'dashboard-metrics',
            timestamp: new Date(Date.UTC(2026, 2, 10, 11, 45)).toISOString(),
            details: 'Auditor exported morning transparency snapshot.',
          }),
        );
      }

      return seedLogs;
    },
  );

  return {
    users,
    stations,
    submissions,
    auditLogs,
  };
}

function buildLog(input: {
  actorId: string;
  actorName: string;
  action: string;
  entityId: string;
  timestamp: string;
  details: string;
}): AuditLogRecord {
  return {
    id: `log-${hashValue(`${input.action}|${input.entityId}|${input.timestamp}`).slice(0, 10)}`,
    actorId: input.actorId,
    actorName: input.actorName,
    action: input.action,
    entity: 'submission',
    entityId: input.entityId,
    timestamp: input.timestamp,
    details: input.details,
  };
}

function hashValue(value: string) {
  return createHash('sha256').update(value).digest('hex');
}
