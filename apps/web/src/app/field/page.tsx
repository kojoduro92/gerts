'use client';

import { ChangeEvent, useMemo, useState, useTransition } from 'react';
import {
  attachEvidence,
  createSubmission,
  fetchStations,
  finalizeSubmission,
  login,
  type AuthUser,
  type StationRecord,
} from '@/lib/api';

export default function FieldPage() {
  const [token, setToken] = useState('');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [stations, setStations] = useState<StationRecord[]>([]);
  const [stationCode, setStationCode] = useState('');
  const [candidateA, setCandidateA] = useState('120');
  const [candidateB, setCandidateB] = useState('138');
  const [candidateC, setCandidateC] = useState('52');
  const [invalidVotes, setInvalidVotes] = useState('1');
  const [notes, setNotes] = useState('Pink sheet captured and totals cross-checked at station.');
  const [file, setFile] = useState<File | null>(null);
  const [statusText, setStatusText] = useState(
    'Sign in as the seeded field officer to submit a polling-station result.',
  );
  const [receiptHash, setReceiptHash] = useState('');
  const [isPending, startTransition] = useTransition();

  const turnout = useMemo(
    () =>
      Number(candidateA || 0) +
      Number(candidateB || 0) +
      Number(candidateC || 0) +
      Number(invalidVotes || 0),
    [candidateA, candidateB, candidateC, invalidVotes],
  );

  function handleLogin() {
    startTransition(async () => {
      try {
        const response = await login('officer1@gerts.local', 'Officer123!');
        setToken(response.accessToken);
        setUser(response.user);
        const nextStations = await fetchStations(response.accessToken);
        setStations(nextStations);
        setStationCode(nextStations[0]?.code ?? '');
        setStatusText(`Signed in as ${response.user.name}. Ready to submit a station result.`);
      } catch {
        setStatusText('Login failed. Ensure the API is running.');
      }
    });
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const nextFile = event.target.files?.[0] ?? null;
    setFile(nextFile);
  }

  function handleSubmit() {
    if (!token || !stationCode) {
      setStatusText('Sign in and choose a station first.');
      return;
    }

    startTransition(async () => {
      try {
        const submission = await createSubmission(token, {
          stationCode,
          electionName: 'Ghana General Election 2026',
          candidateA: Number(candidateA),
          candidateB: Number(candidateB),
          candidateC: Number(candidateC),
          invalidVotes: Number(invalidVotes),
          turnout,
          notes,
        });

        if (file) {
          const dataUrl = await readFileAsDataUrl(file);
          await attachEvidence(token, submission.id, {
            fileName: file.name,
            mimeType: file.type || 'application/octet-stream',
            dataUrl,
          });
        }

        const finalized = await finalizeSubmission(token, submission.id);
        setReceiptHash(finalized.receiptHash ?? '');
        setStatusText(
          `Submission finalized for ${finalized.stationCode}. Anchor: ${finalized.anchorRef}.`,
        );
      } catch {
        setStatusText('Submission failed. Check that all values are valid and try again.');
      }
    });
  }

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-8 px-6 py-10">
      <section className="grid gap-6 lg:grid-cols-[0.75fr_1.25fr]">
        <div className="rounded-[2rem] border border-black/10 bg-[#17382d] p-6 text-white">
          <p className="font-mono text-xs uppercase tracking-[0.35em] text-amber-300">
            Field capture workflow
          </p>
          <h2 className="mt-3 text-3xl font-semibold">Responsive stand-in for the mobile app</h2>
          <p className="mt-3 text-sm leading-7 text-white/78">
            The project brief specifies a Flutter capture app. For the academic prototype, this page
            reproduces the same flow with a mobile-friendly web form.
          </p>
          <button
            onClick={handleLogin}
            disabled={isPending}
            className="mt-6 rounded-2xl bg-amber-300 px-4 py-3 text-sm font-semibold text-slate-950 disabled:opacity-60"
          >
            {isPending ? 'Signing in...' : 'Sign in as field officer'}
          </button>
          <div className="mt-4 rounded-2xl bg-white/10 p-4 text-sm text-white/80">
            {statusText}
          </div>
        </div>

        <div className="rounded-[2rem] border border-black/10 bg-white/80 p-6">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block text-sm">
              <span className="mb-2 block text-slate-600">Polling station</span>
              <select
                value={stationCode}
                onChange={(event) => setStationCode(event.target.value)}
                className="w-full rounded-2xl border border-black/10 bg-slate-50 px-4 py-3 outline-none"
              >
                {stations.map((station) => (
                  <option key={station.id} value={station.code}>
                    {station.code} · {station.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              <span className="mb-2 block text-slate-600">Evidence file</span>
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={handleFileChange}
                className="w-full rounded-2xl border border-black/10 bg-slate-50 px-4 py-3 outline-none"
              />
            </label>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {[
              ['Candidate A', candidateA, setCandidateA],
              ['Candidate B', candidateB, setCandidateB],
              ['Candidate C', candidateC, setCandidateC],
              ['Invalid votes', invalidVotes, setInvalidVotes],
            ].map(([label, value, setter]) => (
              <label key={label as string} className="block text-sm">
                <span className="mb-2 block text-slate-600">{label as string}</span>
                <input
                  value={value as string}
                  onChange={(event) => (setter as (value: string) => void)(event.target.value)}
                  className="w-full rounded-2xl border border-black/10 bg-slate-50 px-4 py-3 outline-none"
                />
              </label>
            ))}
          </div>

          <div className="mt-5 rounded-[1.5rem] bg-slate-950 p-4 text-white">
            <p className="text-sm text-white/70">Computed turnout</p>
            <p className="mt-1 text-3xl font-semibold">{turnout}</p>
          </div>

          <label className="mt-5 block text-sm">
            <span className="mb-2 block text-slate-600">Submission notes</span>
            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={4}
              className="w-full rounded-2xl border border-black/10 bg-slate-50 px-4 py-3 outline-none"
            />
          </label>

          <button
            onClick={handleSubmit}
            disabled={isPending || !user}
            className="mt-6 w-full rounded-2xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {isPending ? 'Submitting...' : 'Submit and finalize'}
          </button>

          <div className="mt-4 rounded-2xl bg-amber-50 p-4 text-sm text-slate-700">
            {receiptHash ? (
              <>
                <p className="font-semibold">Receipt generated</p>
                <p className="mt-2 font-mono text-xs">{receiptHash}</p>
              </>
            ) : (
              'After submission, the demo will generate a receipt hash and anchor reference.'
            )}
          </div>
        </div>
      </section>
    </main>
  );
}

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
