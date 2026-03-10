'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  fetchPublicResults,
  PublicResultsResponse,
  verifyReceipt,
} from '@/lib/api';

export default function HomePage() {
  const [data, setData] = useState<PublicResultsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [receiptInput, setReceiptInput] = useState('');
  const [proofResult, setProofResult] = useState<string>('');

  useEffect(() => {
    fetchPublicResults()
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  async function handleReceiptLookup() {
    if (!receiptInput.trim()) {
      return;
    }

    try {
      const proof = await verifyReceipt(receiptInput.trim());
      setProofResult(
        `${proof.stationCode} is ${proof.status}. Anchor: ${proof.anchorRef}.`,
      );
    } catch {
      setProofResult('Receipt not found in the current demo dataset.');
    }
  }

  const summary = data?.summary;

  return (
    <main className="mx-auto flex max-w-7xl flex-col gap-8 px-6 py-10">
      <section className="grid gap-6 lg:grid-cols-[1.4fr_0.8fr]">
        <div className="rounded-[2rem] border border-black/10 bg-[#17382d] p-8 text-white shadow-[0_20px_80px_rgba(23,56,45,0.18)]">
          <p className="font-mono text-xs uppercase tracking-[0.35em] text-amber-300">
            Public transparency portal
          </p>
          <h2 className="mt-4 max-w-2xl text-4xl font-semibold tracking-tight">
            Near real-time polling-station reporting with receipts, verification, and public visibility.
          </h2>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-white/78">
            This academic prototype mirrors the project brief with a lightweight stack:
            field submission, evidence capture, receipt hashing, audit logs, and a public dashboard.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/field"
              className="rounded-full bg-amber-300 px-5 py-3 text-sm font-semibold text-slate-950"
            >
              Submit station result
            </Link>
            <Link
              href="/admin"
              className="rounded-full border border-white/20 px-5 py-3 text-sm font-semibold text-white"
            >
              Review in admin console
            </Link>
          </div>
        </div>

        <div className="rounded-[2rem] border border-black/10 bg-white/80 p-6 shadow-[0_20px_70px_rgba(0,0,0,0.06)]">
          <p className="font-mono text-xs uppercase tracking-[0.35em] text-emerald-700">
            Receipt verification
          </p>
          <h3 className="mt-3 text-2xl font-semibold">Independent proof lookup</h3>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            Use any receipt hash shown below to confirm status and anchor reference.
          </p>
          <div className="mt-5 space-y-3">
            <input
              value={receiptInput}
              onChange={(event) => setReceiptInput(event.target.value)}
              placeholder="Paste a receipt hash"
              className="w-full rounded-2xl border border-black/10 bg-slate-50 px-4 py-3 text-sm outline-none ring-0"
            />
            <button
              onClick={handleReceiptLookup}
              className="w-full rounded-2xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white"
            >
              Check proof
            </button>
          </div>
          <div className="mt-4 min-h-14 rounded-2xl bg-amber-50 p-4 text-sm text-slate-700">
            {proofResult || 'Try one of the recent published receipts from the table below.'}
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-4">
        {[
          ['Published stations', summary?.publishedStations ?? 0],
          ['Total stations', summary?.totalStations ?? 0],
          ['Reported turnout', summary?.totalTurnout ?? 0],
          ['Verification rate', `${summary?.verificationRate ?? 0}%`],
        ].map(([label, value]) => (
          <article
            key={label}
            className="rounded-[1.5rem] border border-black/10 bg-white/75 p-5 shadow-[0_12px_40px_rgba(0,0,0,0.04)]"
          >
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-2 text-3xl font-semibold">{value}</p>
          </article>
        ))}
      </section>

      <section className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="rounded-[2rem] border border-black/10 bg-white/80 p-6">
          <p className="font-mono text-xs uppercase tracking-[0.35em] text-emerald-700">
            Regional progress
          </p>
          <div className="mt-5 space-y-4">
            {loading && <p className="text-sm text-slate-500">Loading results...</p>}
            {data?.regionStats.map((region) => (
              <div key={region.region}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="font-semibold">{region.region}</span>
                  <span className="text-slate-500">
                    {region.publishedCount}/{region.stationCount} published
                  </span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-emerald-700"
                    style={{ width: `${region.progress}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[2rem] border border-black/10 bg-white/80 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.35em] text-emerald-700">
                Published stations
              </p>
              <h3 className="mt-2 text-2xl font-semibold">Verified public records</h3>
            </div>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-900">
              Read-only view
            </span>
          </div>
          <div className="mt-5 overflow-hidden rounded-3xl border border-black/10">
            <table className="w-full border-collapse text-sm">
              <thead className="bg-slate-950 text-left text-white">
                <tr>
                  <th className="px-4 py-3">Station</th>
                  <th className="px-4 py-3">Region</th>
                  <th className="px-4 py-3">Turnout</th>
                  <th className="px-4 py-3">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5 bg-white">
                {data?.publishedResults.map((record) => (
                  <tr key={record.id}>
                    <td className="px-4 py-3">
                      <div className="font-semibold">{record.stationCode}</div>
                      <div className="text-slate-500">{record.stationName}</div>
                    </td>
                    <td className="px-4 py-3">{record.region}</td>
                    <td className="px-4 py-3">{record.totals.turnout}</td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {record.receiptHash?.slice(0, 18)}...
                    </td>
                  </tr>
                ))}
                {!loading && data?.publishedResults.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                      No published results yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="rounded-[2rem] border border-black/10 bg-white/80 p-6">
        <p className="font-mono text-xs uppercase tracking-[0.35em] text-emerald-700">
          Demo notes
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {[
            'The field submission page stands in for the mobile capture workflow in the project brief.',
            'Receipts and anchor references are deterministic demo hashes instead of a live blockchain network.',
            'The seeded data mirrors the synthetic election dataset approach described in the PDF appendices.',
          ].map((note) => (
            <div key={note} className="rounded-[1.5rem] bg-slate-100 p-4 text-sm leading-7 text-slate-700">
              {note}
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
