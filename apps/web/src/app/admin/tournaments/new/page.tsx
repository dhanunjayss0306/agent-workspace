'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useDo4You } from '@/lib/store';
import type { Sport, TournamentFormat } from '@/lib/types';
import { Check, ChevronRight } from 'lucide-react';

const STEPS = ['1. Basic Info', '2. Sport & Format', '3. Teams & Fixtures', '4. Review & Publish'];

export default function CreateTournamentPage() {
  const router = useRouter();
  const { store, createTournament, lastError } = useDo4You();
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [organizerName, setOrganizerName] = useState('');
  const [venue, setVenue] = useState('');
  const [location, setLocation] = useState('');

  const [sport, setSport] = useState<Sport>('cricket');
  const [format, setFormat] = useState<TournamentFormat>('Knockout');

  const [maxTeams, setMaxTeams] = useState(8);
  const [teamSize, setTeamSize] = useState(11);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [registrationDeadline, setRegistrationDeadline] = useState('');
  const [initialTeamsText, setInitialTeamsText] = useState('');

  useEffect(() => {
    if (!organizerName && store.session.role === 'main_admin') setOrganizerName(store.session.name);
  }, [organizerName, store.session.name, store.session.role]);

  if (store.session.role !== 'main_admin') {
    return (
      <main className="max-w-xl mx-auto px-4 py-10">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h1 className="text-xl font-bold text-[#0F172A]">Organizer Access Required</h1>
          <p className="text-sm text-slate-600">
            Only the provisioned Main Admin account can create tournaments.
          </p>
          <div className="flex gap-3 pt-2">
            <Link href="/login" className="px-4 py-2.5 rounded-lg bg-[#0071E3] text-white text-sm font-semibold">Sign in</Link>
            <Link href="/tournaments" className="px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold">
              Back to Tournaments
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const handlePublish = async () => {
    const sideNames = initialTeamsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!name.trim()) {
      setError('Enter a tournament name.');
      setStep(0);
      return;
    }
    if (sideNames.length !== 2) {
      setError('Enter exactly two participants to create the one upcoming match.');
      setStep(2);
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const created = await createTournament({
      name: name.trim(),
      sport,
      format,
      location,
      venue,
      startDate,
      endDate,
      registrationDeadline,
      maxTeams,
      teamSize,
      organizerName,
      sideNames,
      });
      router.push(`/tournaments/${created.id}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to publish this tournament.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0F172A]">Create Tournament</h1>
        <p className="text-sm text-slate-500 mt-1">
          Step-by-step setup for Cricket, Badminton, or Football. Generates a Tournament ID and initial fixtures immediately.
        </p>
      </div>

      {(error || lastError) && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error || lastError}</p>}

      {/* SportinU step tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {STEPS.map((label, idx) => (
          <button
            key={label}
            type="button"
            onClick={() => setStep(idx)}
            className={`px-3 py-2.5 rounded-xl border text-xs font-bold text-left transition-colors ${
              step === idx
                ? 'bg-[#0F172A] text-white border-[#0F172A]'
                : idx < step
                ? 'bg-emerald-50 text-[#059669] border-emerald-200'
                : 'bg-white text-slate-500 border-slate-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        {step === 0 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">Tournament Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter tournament name"
                className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">Venue</label>
                <input
                  type="text"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">City / Country</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">Organizer Name</label>
              <input
                type="text"
                value={organizerName}
                onChange={(e) => setOrganizerName(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-2">Select Sport (Phase 1)</label>
              <div className="grid grid-cols-3 gap-3">
                {(['cricket', 'badminton', 'football'] as Sport[]).map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => {
                      setSport(sp);
                      setTeamSize(sp === 'cricket' ? 11 : sp === 'badminton' ? 2 : 11);
                    }}
                    className={`py-3 px-4 rounded-xl border text-sm font-bold capitalize ${
                      sport === sp
                        ? 'bg-[#0071E3] text-white border-[#0071E3]'
                        : 'bg-slate-50 text-[#0F172A] border-slate-200'
                    }`}
                  >
                    {sp}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-2">Competition Format</label>
              <div className="grid grid-cols-2 gap-2.5">
                {(['Knockout', 'Round Robin', 'League', 'Group + Knockout'] as TournamentFormat[]).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setFormat(fmt)}
                    className={`py-2.5 px-3 rounded-lg border text-sm font-semibold text-left ${
                      format === fmt
                        ? 'bg-[#0F172A] text-white border-[#0F172A]'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">Max Teams</label>
                <input
                  type="number"
                  min={2}
                  value={maxTeams}
                  onChange={(e) => setMaxTeams(Number(e.target.value) || 2)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">Team Size</label>
                <input
                  type="number"
                  min={1}
                  value={teamSize}
                  onChange={(e) => setTeamSize(Number(e.target.value) || 1)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">Reg. Deadline</label>
                <input
                  type="date"
                  value={registrationDeadline}
                  onChange={(e) => setRegistrationDeadline(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">
              Participants (enter exactly two names for the one match)
              </label>
              <textarea
                rows={4}
                value={initialTeamsText}
                onChange={(e) => setInitialTeamsText(e.target.value)}
                placeholder={'Participant A\nParticipant B'}
                className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3 text-sm">
            <h2 className="text-base font-bold text-[#0F172A]">Review Tournament Settings</h2>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
              <div><strong>Name:</strong> {name.trim() || 'Not entered'}</div>
              <div><strong>Sport &amp; Format:</strong> <span className="capitalize">{sport}</span> • {format}</div>
              <div><strong>Venue:</strong> {venue}, {location}</div>
              <div><strong>Dates:</strong> {startDate} to {endDate} (Reg closes {registrationDeadline})</div>
              <div><strong>Capacity:</strong> {maxTeams} teams, {teamSize} players per side</div>
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 disabled:opacity-40"
          >
            Back
          </button>

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0071E3] text-white text-sm font-semibold hover:bg-[#005BB5]"
            >
              Next Step
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handlePublish()}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#059669] text-white text-sm font-bold hover:bg-emerald-700"
            >
              <Check className="w-4 h-4" />
              {saving ? 'Publishing…' : 'Publish Tournament'}
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
