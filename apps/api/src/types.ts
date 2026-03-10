export type Role = 'admin' | 'verifier' | 'auditor' | 'field_officer';

export type UserRecord = {
  id: string;
  name: string;
  email: string;
  password: string;
  role: Role;
  region: string;
};

export type StationRecord = {
  id: string;
  code: string;
  name: string;
  region: string;
  constituency: string;
  registeredVoters: number;
};

export type TotalsRecord = {
  candidateA: number;
  candidateB: number;
  candidateC: number;
  invalidVotes: number;
  turnout: number;
};

export type EvidenceRecord = {
  id: string;
  fileName: string;
  mimeType: string;
  size: number;
  hashSha256: string;
  dataUrl?: string;
  uploadedAt: string;
};

export type VerificationRecord = {
  decision: 'verified' | 'rejected';
  remarks: string;
  verifiedBy: string;
  verifiedAt: string;
};

export type SubmissionStatus =
  | 'draft'
  | 'submitted'
  | 'verified'
  | 'rejected'
  | 'published';

export type SubmissionRecord = {
  id: string;
  electionName: string;
  stationCode: string;
  stationName: string;
  region: string;
  constituency: string;
  submittedBy: string;
  status: SubmissionStatus;
  notes: string;
  totals: TotalsRecord;
  evidence: EvidenceRecord[];
  receiptHash?: string;
  anchorRef?: string;
  verification?: VerificationRecord;
  publishedAt?: string;
  publishedScope?: 'provisional' | 'final';
  createdAt: string;
  updatedAt: string;
};

export type AuditLogRecord = {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  entity: string;
  entityId: string;
  timestamp: string;
  details: string;
};

export type AppState = {
  users: UserRecord[];
  stations: StationRecord[];
  submissions: SubmissionRecord[];
  auditLogs: AuditLogRecord[];
};

export type AuthPayload = {
  sub: string;
  role: Role;
  name: string;
  email: string;
};
