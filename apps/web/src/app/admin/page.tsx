'use client';

import { useMemo, useState, useTransition } from 'react';
import {
  fetchAuditLogs,
  fetchDashboardMetrics,
  fetchSubmissions,
  login,
  publishSubmission,
  type AuthUser,
  type DashboardMetrics,
  type SubmissionRecord,
  verifySubmission,
} from '@/lib/api';

const demoUsers = [
  { label: 'Admin', email: 'admin@gerts.local', password: 'Admin123!' },
  { label: 'Verifier', email: 'verifier@gerts.local', password: 'Verify123!' },
  { label: 'Auditor', email: 'auditor@gerts.local', password: 'Audit123!' },
];

export default function AdminPage() {
  const [selectedAccount, setSelectedAccount] = useState(demoUsers[0].email);
  const [password, setPassword] = useState(demoUsers[0].password);
  const [token, setToken] = useState('');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [logs, setLogs] = useState<DashboardMetrics['recentAudit']>([]);
  const [message, setMessage] = useState('Select a demo account to review the dashboard.');
  const [isPending, startTransition] = useTransition();

  const canVerify = user?.role === 'admin' || user?.role === 'verifier';
  const canPublish = user?.role === 'admin';

  async function refreshDashboard(activeToken: string) {
    const [nextMetrics, nextSubmissions, nextLogs] = await Promise.all([
      fetchDashboardMetrics(activeToken),
      fetchSubmissions(activeToken),
      fetchAuditLogs(activeToken),
    ]);

    setMetrics(nextMetrics);
    setSubmissions(nextSubmissions);
    setLogs(nextLogs.slice(0, 8));
  }

  function handleLogin() {
    startTransition(async () => {
      try {
        const response = await login(selectedAccount, password);
        setToken(response.accessToken);
        setUser(response.user);
        await refreshDashboard(response.accessToken);
        setMessage(`Signed in as ${response.user.name} (${response.user.role}).`);
      } catch {
        setMessage('Login failed. Use one of the seeded demo accounts.');
      }
    });
  }

  function handleVerify(submissionId: string) {
    if (!token) {
      return;
    }

    startTransition(async () => {
      await verifySubmission(token, submissionId, 'verified');
      await refreshDashboard(token);
      setMessage(`Submission ${submissionId.slice(0, 8)} verified.`);
    });
  }

  function handlePublish(submissionId: string) {
    if (!token) {
      return;
    }

    startTransition(async () => {
      await publishSubmission(token, submissionId);
      await refreshDashboard(token);
      setMessage(`Submission ${submissionId.slice(0, 8)} published.`);
    });
  }

  const reviewQueue = useMemo(
    () =>
      submissions.filter((record) =>
        ['submitted', 'verified', 'published'].includes(record.status),
      ),
    [submissions],
  );

  return (
    <main className="mx-auto flex max-w-7xl flex-col gap-8 px-6 py-10">
      <section className="grid gap-6 lg:grid-cols-[0.75fr_1.25fr]">
        <div className="rounded-[2rem] border border-black/10 bg-[#10281f] p-6 text-white">
          <p className="font-mono text-xs uppercase tracking-[0.35em] text-amber-300">
            Admin and audit console
          </p>
          <h2 className="mt-3 text-3xl font-semibold">Role-aware review workflow</h2>
          <p className="mt-3 text-sm leading-7 text-white/75">
            This console covers the brief items around verification, approval trail, anomaly visibility,
            and audit access.
          </p>
          <div className="mt-6 space-y-3">
            <label className="block text-sm">
              <span className="mb-2 block text-white/75">Demo account</span>
              <select
                value={selectedAccount}
                onChange={(event) => {
                  const account = demoUsers.find(
                    (entry) => entry.email === event.target.value,
                  );
                  setSelectedAccount(event.target.value);
                  setPassword(account?.password ?? '');
                }}
                className="w-full rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-white outline-none"
              >
                {demoUsers.map((account) => (
                  <option key={account.email} value={account.email} className="text-slate-950">
                    {account.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              <span className="mb-2 block text-white/75">Password</span>
              <input
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-white outline-none"
              />
            </label>
            <button
              onClick={handleLogin}
              disabled={isPending}
              className="w-full rounded-2xl bg-amber-300 px-4 py-3 text-sm font-semibold text-slate-950 disabled:opacity-60"
            >
              {isPending ? 'Signing in...' : 'Open console'}
            </button>
          </div>
          <div className="mt-4 rounded-2xl bg-white/10 p-4 text-sm text-white/80">
            {message}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          {(metrics?.kpis ?? []).map((item) => (
            <article
              key={item.label}
              className="rounded-[1.5rem] border border-black/10 bg-white/80 p-5"
            >
              <p className="text-sm text-slate-500">{item.label}</p>
              <p className="mt-2 text-3xl font-semibold">{item.value}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="rounded-[2rem] border border-black/10 bg-white/80 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.35em] text-emerald-700">
                Review queue
              </p>
              <h3 className="mt-2 text-2xl font-semibold">Verification and publication</h3>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
              {user ? user.role : 'not signed in'}
            </span>
          </div>
          <div className="mt-5 space-y-4">
            {reviewQueue.map((record) => (
              <article
                key={record.id}
                className="rounded-[1.5rem] border border-black/10 bg-slate-50 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">
                      {record.stationCode} · {record.stationName}
                    </p>
                    <p className="text-sm text-slate-500">
                      {record.region} · {record.status} · turnout {record.totals.turnout}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {canVerify && record.status === 'submitted' && (
                      <button
                        onClick={() => handleVerify(record.id)}
                        className="rounded-full bg-emerald-700 px-3 py-2 text-xs font-semibold text-white"
                      >
                        Verify
                      </button>
                    )}
                    {canPublish && record.status === 'verified' && (
                      <button
                        onClick={() => handlePublish(record.id)}
                        className="rounded-full bg-slate-950 px-3 py-2 text-xs font-semibold text-white"
                      >
                        Publish
                      </button>
                    )}
                  </div>
                </div>
                <p className="mt-3 text-sm text-slate-700">{record.notes || 'No notes added.'}</p>
                {record.receiptHash && (
                  <p className="mt-3 font-mono text-xs text-slate-500">
                    {record.receiptHash.slice(0, 24)}...
                  </p>
                )}
              </article>
            ))}
            {reviewQueue.length === 0 && (
              <div className="rounded-[1.5rem] bg-slate-100 p-6 text-sm text-slate-500">
                Sign in to load the review queue.
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-[2rem] border border-black/10 bg-white/80 p-6">
            <p className="font-mono text-xs uppercase tracking-[0.35em] text-emerald-700">
              Anomaly flags
            </p>
            <div className="mt-4 space-y-3">
              {(metrics?.anomalyFlags ?? []).map((flag) => (
                <div key={flag.submissionId} className="rounded-2xl bg-amber-50 p-4 text-sm">
                  <p className="font-semibold">{flag.stationCode}</p>
                  <p className="text-slate-600">{flag.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[2rem] border border-black/10 bg-white/80 p-6">
            <p className="font-mono text-xs uppercase tracking-[0.35em] text-emerald-700">
              Recent audit logs
            </p>
            <div className="mt-4 space-y-3">
              {logs.map((log) => (
                <div key={log.id} className="rounded-2xl border border-black/10 p-4 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{log.actorName}</span>
                    <span className="font-mono text-xs text-slate-500">
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-600">{log.action}</p>
                  <p className="mt-2 text-slate-700">{log.details}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
