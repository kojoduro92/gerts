export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000';

export type AuthUser = {
  sub: string;
  role: 'admin' | 'verifier' | 'auditor' | 'field_officer';
  name: string;
  email: string;
};

export type SubmissionRecord = {
  id: string;
  stationCode: string;
  stationName: string;
  region: string;
  constituency: string;
  status: 'draft' | 'submitted' | 'verified' | 'rejected' | 'published';
  notes: string;
  receiptHash?: string;
  anchorRef?: string;
  publishedScope?: 'provisional' | 'final';
  totals: {
    candidateA: number;
    candidateB: number;
    candidateC: number;
    invalidVotes: number;
    turnout: number;
  };
  verification?: {
    decision: 'verified' | 'rejected';
    remarks: string;
    verifiedBy: string;
    verifiedAt: string;
  };
  createdAt: string;
  updatedAt: string;
};

export type PublicResultsResponse = {
  summary: {
    totalStations: number;
    publishedStations: number;
    totalTurnout: number;
    verificationRate: number;
    receiptCount: number;
  };
  regionStats: Array<{
    region: string;
    stationCount: number;
    publishedCount: number;
    turnout: number;
    progress: number;
  }>;
  publishedResults: SubmissionRecord[];
  recentReceipts: Array<{
    stationCode: string;
    receiptHash?: string;
  }>;
};

export type DashboardMetrics = {
  kpis: Array<{ label: string; value: number }>;
  statusBreakdown: Array<{ status: string; count: number }>;
  pendingSubmissions: SubmissionRecord[];
  verifiedSubmissions: SubmissionRecord[];
  anomalyFlags: Array<{
    submissionId: string;
    stationCode: string;
    label: string;
    status: string;
  }>;
  recentAudit: Array<{
    id: string;
    actorName: string;
    action: string;
    entityId: string;
    timestamp: string;
    details: string;
  }>;
};

export type StationRecord = {
  id: string;
  code: string;
  name: string;
  region: string;
  constituency: string;
  registeredVoters: number;
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request failed with status ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export function login(email: string, password: string) {
  return request<{ accessToken: string; user: AuthUser }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function fetchPublicResults() {
  return request<PublicResultsResponse>('/public/results');
}

export function fetchStations(token: string) {
  return request<StationRecord[]>('/stations', {
    headers: withAuth(token),
  });
}

export function fetchSubmissions(token: string) {
  return request<SubmissionRecord[]>('/submissions', {
    headers: withAuth(token),
  });
}

export function fetchDashboardMetrics(token: string) {
  return request<DashboardMetrics>('/dashboard/metrics', {
    headers: withAuth(token),
  });
}

export function fetchAuditLogs(token: string) {
  return request<DashboardMetrics['recentAudit']>('/audit/logs', {
    headers: withAuth(token),
  });
}

export function createSubmission(
  token: string,
  payload: Record<string, unknown>,
) {
  return request<SubmissionRecord>('/submissions', {
    method: 'POST',
    headers: withAuth(token),
    body: JSON.stringify(payload),
  });
}

export function attachEvidence(
  token: string,
  submissionId: string,
  payload: Record<string, unknown>,
) {
  return request(`/submissions/${submissionId}/evidence`, {
    method: 'POST',
    headers: withAuth(token),
    body: JSON.stringify(payload),
  });
}

export function finalizeSubmission(token: string, submissionId: string) {
  return request<SubmissionRecord>(`/submissions/${submissionId}/finalize`, {
    method: 'POST',
    headers: withAuth(token),
  });
}

export function verifySubmission(
  token: string,
  submissionId: string,
  decision: 'verified' | 'rejected',
) {
  return request<SubmissionRecord>(`/submissions/${submissionId}/verify`, {
    method: 'POST',
    headers: withAuth(token),
    body: JSON.stringify({
      decision,
      remarks:
        decision === 'verified'
          ? 'Verified against evidence and receipt.'
          : 'Rejected during review.',
    }),
  });
}

export function publishSubmission(token: string, submissionId: string) {
  return request<SubmissionRecord>(`/submissions/${submissionId}/publish`, {
    method: 'POST',
    headers: withAuth(token),
    body: JSON.stringify({ scope: 'provisional' }),
  });
}

export function verifyReceipt(receiptHash: string) {
  return request<{
    submissionId: string;
    stationCode: string;
    status: string;
    receiptHash: string;
    anchorRef: string;
    verifiedAt?: string;
    totals: {
      candidateA: number;
      candidateB: number;
      candidateC: number;
      invalidVotes: number;
      turnout: number;
    };
  }>(`/verify/${receiptHash}`);
}

function withAuth(token: string) {
  return {
    Authorization: `Bearer ${token}`,
  };
}
