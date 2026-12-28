import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  CheckCircle2,
  Clock,
  HelpCircle,
  Info,
  Plus,
  ThumbsDown,
  ThumbsUp,
  UserCheck,
  Vote,
} from 'lucide-react';
import type { Trip, TripMember, UserProfile } from '../../types';
import { AlertBanner, Badge, Button, Card, Input, Modal } from '../ui';

export interface TripVotingSectionProps {
  trip: Trip;
  members: TripMember[];
  currentUser: UserProfile;
  isOrganizer: boolean;
  destinations?: string[];
}

type VoteChoice = 'agree' | 'disagree' | 'not_sure';

interface LocalVotingPoll {
  id: string;
  targetName: string;
  question: string;
  votes: Record<string, VoteChoice>; // memberId -> choice
  createdAt: string;
}

function getStorageKey(tripId: string): string {
  return `weekora_trip_voting_${tripId}`;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function extractSeedDestinations(trip: Trip, destinations?: string[]): string[] {
  if (destinations && destinations.length > 0) {
    const cleaned = destinations.map((d) => d.trim()).filter(Boolean);
    if (cleaned.length > 0) return Array.from(new Set(cleaned));
  }
  const split = trip.destination
    .split(/→|->|,/)
    .map((s) => s.trim())
    .filter(Boolean);
  return split.length > 0 ? Array.from(new Set(split)) : [trip.destination || 'this destination'];
}

function buildSeedPolls(trip: Trip, destinations?: string[]): LocalVotingPoll[] {
  const dests = extractSeedDestinations(trip, destinations);
  const now = new Date().toISOString();
  return dests.map((dest, idx) => ({
    id: `vote-${trip.id}-${idx}-${dest.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    targetName: dest,
    question: `Are you interested in visiting ${dest} during this trip?`,
    votes: {},
    createdAt: now,
  }));
}

function loadPollsFromStorage(trip: Trip, destinations?: string[]): LocalVotingPoll[] {
  try {
    const raw = window.localStorage.getItem(getStorageKey(trip.id));
    if (raw) {
      const parsed = JSON.parse(raw) as LocalVotingPoll[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fall back to seeded polls
  }
  return buildSeedPolls(trip, destinations);
}

export const TripVotingSection: React.FC<TripVotingSectionProps> = ({
  trip,
  members,
  currentUser,
  isOrganizer,
  destinations,
}) => {
  const prefersReduced = useReducedMotion();

  const [polls, setPolls] = useState<LocalVotingPoll[]>(() =>
    loadPollsFromStorage(trip, destinations)
  );
  const [activePollId, setActivePollId] = useState<string>(() => polls[0]?.id ?? '');

  // Default active voter to currentUser's member record or first member
  const defaultVoterId = useMemo(() => {
    const match = members.find(
      (m) =>
        m.userId === currentUser.id ||
        m.email.toLowerCase() === currentUser.email.toLowerCase()
    );
    return match?.id ?? members[0]?.id ?? '';
  }, [members, currentUser]);

  const [activeVoterId, setActiveVoterId] = useState<string>(defaultVoterId);

  // Create Voting Poll modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [newTarget, setNewTarget] = useState('');
  const [newQuestion, setNewQuestion] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);

  // Reload polls when switching trips
  useEffect(() => {
    const loaded = loadPollsFromStorage(trip, destinations);
    setPolls(loaded);
    setActivePollId(loaded[0]?.id ?? '');
  }, [trip.id]);

  // Keep activeVoterId valid if members list changes
  useEffect(() => {
    if (!members.some((m) => m.id === activeVoterId)) {
      setActiveVoterId(defaultVoterId);
    }
  }, [members, activeVoterId, defaultVoterId]);

  // Persist polls locally per trip.id
  useEffect(() => {
    try {
      window.localStorage.setItem(getStorageKey(trip.id), JSON.stringify(polls));
    } catch {
      // Ignore storage quota errors
    }
  }, [trip.id, polls]);

  const activePoll = useMemo(
    () => polls.find((p) => p.id === activePollId) ?? polls[0] ?? null,
    [polls, activePollId]
  );

  const memberIdSet = useMemo(() => new Set(members.map((m) => m.id)), [members]);

  // Tally votes strictly for current trip members
  const tally = useMemo(() => {
    let agree = 0;
    let disagree = 0;
    let notSure = 0;
    if (activePoll) {
      for (const [mId, choice] of Object.entries(activePoll.votes)) {
        if (!memberIdSet.has(mId)) continue;
        if (choice === 'agree') agree += 1;
        else if (choice === 'disagree') disagree += 1;
        else if (choice === 'not_sure') notSure += 1;
      }
    }
    const responded = agree + disagree + notSure;
    const totalMembers = members.length;
    const agreePct = responded > 0 ? (agree / responded) * 100 : 0;
    const notSurePct = responded > 0 ? (notSure / responded) * 100 : 0;
    const disagreePct = responded > 0 ? (disagree / responded) * 100 : 0;

    const responseStatus =
      totalMembers > 0 && responded === totalMembers
        ? 'Everyone Has Responded'
        : 'Waiting for Members';

    let preferenceStatus:
      | { label: string; variant: 'success' | 'danger' | 'warning' }
      | null = null;
    if (responded >= 1) {
      if (agree > disagree && agree >= responded / 2) {
        preferenceStatus = { label: 'Group Preference: Approved', variant: 'success' };
      } else if (disagree > agree && disagree >= responded / 2) {
        preferenceStatus = { label: 'Group Preference: Not Approved', variant: 'danger' };
      } else {
        preferenceStatus = { label: 'Group Decision: Inconclusive', variant: 'warning' };
      }
    }

    return {
      agree,
      disagree,
      notSure,
      responded,
      totalMembers,
      agreePct,
      notSurePct,
      disagreePct,
      responseStatus,
      preferenceStatus,
    };
  }, [activePoll, memberIdSet, members.length]);

  const activeVoterChoice: VoteChoice | undefined =
    activePoll && activeVoterId ? activePoll.votes[activeVoterId] : undefined;

  const handleCastVote = (choice: VoteChoice) => {
    if (!activePoll || !activeVoterId) return;
    setPolls((prev) =>
      prev.map((poll) =>
        poll.id === activePoll.id
          ? {
              ...poll,
              votes: {
                ...poll.votes,
                [activeVoterId]: choice,
              },
            }
          : poll
      )
    );
  };

  const handleCreatePoll = (e: React.FormEvent) => {
    e.preventDefault();
    const target = newTarget.trim();
    if (!target) {
      setCreateError('Please enter a destination or activity name.');
      return;
    }
    const question =
      newQuestion.trim() || `Are you interested in ${target} during this trip?`;

    const created: LocalVotingPoll = {
      id: `vote-${trip.id}-${Date.now()}`,
      targetName: target,
      question,
      votes: {},
      createdAt: new Date().toISOString(),
    };

    setPolls((prev) => [...prev, created]);
    setActivePollId(created.id);
    setNewTarget('');
    setNewQuestion('');
    setCreateError(null);
    setCreateOpen(false);
  };

  return (
    <Card className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 font-display flex items-center gap-2">
            <Vote className="h-4 w-4 text-[#0F5C5C]" />
            Trip Voting
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Let everyone share their opinion before finalizing the trip.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Local Member Switcher */}
          {members.length > 0 && (
            <div className="flex items-center gap-2 rounded-xl border border-[#E2DFD7] bg-[#FAFAF8] px-3 py-1.5">
              <UserCheck className="h-3.5 w-3.5 text-[#0F5C5C] shrink-0" />
              <label htmlFor="voting-as-select" className="text-xs font-medium text-slate-500">
                Voting as:
              </label>
              <select
                id="voting-as-select"
                value={activeVoterId}
                onChange={(e) => setActiveVoterId(e.target.value)}
                className="bg-transparent text-xs font-semibold text-slate-900 focus:outline-none cursor-pointer"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {isOrganizer && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setCreateError(null);
                setCreateOpen(true);
              }}
              leftIcon={<Plus className="h-3.5 w-3.5" />}
            >
              Create Voting Poll
            </Button>
          )}
        </div>
      </div>

      {/* Transparent Local Demo Notice */}
      <div className="flex items-start gap-2.5 rounded-xl border border-sky-200/80 bg-sky-50/60 px-3.5 py-2.5 text-xs text-sky-900">
        <Info className="h-4 w-4 text-sky-600 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Local Demo Mode:</strong> Votes are stored locally in this browser for
          demonstration and are not synchronized across remote devices. Majority preference helps
          guide group decisions and does not automatically confirm bookings.
        </p>
      </div>

      {/* Destination / Activity Poll Selector Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {polls.map((poll) => {
          const isActive = activePoll?.id === poll.id;
          const voteCount = Object.keys(poll.votes).filter((id) => memberIdSet.has(id)).length;
          return (
            <motion.button
              key={poll.id}
              type="button"
              whileTap={prefersReduced ? undefined : { scale: 0.97 }}
              onClick={() => setActivePollId(poll.id)}
              className={`relative inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                isActive
                  ? 'border-[#0F5C5C] bg-[#0F5C5C] text-white'
                  : 'border-[#E2DFD7] bg-white text-slate-700 hover:bg-[#FAFAF8]'
              }`}
            >
              <span>{poll.targetName}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {voteCount}/{members.length}
              </span>
            </motion.button>
          );
        })}
      </div>

      {/* Active Poll Body */}
      {activePoll && (
        <AnimatePresence mode="wait">
          <motion.div
            key={activePoll.id}
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 1 } : { opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="space-y-5"
          >
            {/* Question & Tactile Voting Buttons */}
            <div className="rounded-2xl border border-[#ECE9E1] bg-[#FAFAF8] p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h4 className="text-base font-semibold text-slate-900 font-display">
                  {activePoll.question}
                </h4>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge
                    variant={
                      tally.responseStatus === 'Everyone Has Responded' ? 'success' : 'default'
                    }
                  >
                    {tally.responseStatus === 'Everyone Has Responded' ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <Clock className="h-3 w-3" />
                    )}
                    {tally.responseStatus}
                  </Badge>
                  {tally.preferenceStatus && (
                    <Badge variant={tally.preferenceStatus.variant}>
                      {tally.preferenceStatus.label}
                    </Badge>
                  )}
                </div>
              </div>

              {/* 3 Tactile Animated Voting Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <motion.button
                  type="button"
                  disabled={!activeVoterId}
                  whileTap={prefersReduced ? undefined : { scale: 0.96 }}
                  onClick={() => handleCastVote('agree')}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold cursor-pointer transition-all disabled:opacity-50 ${
                    activeVoterChoice === 'agree'
                      ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                      : 'border-emerald-200 bg-white text-emerald-800 hover:bg-emerald-50'
                  }`}
                >
                  <ThumbsUp className="h-4 w-4" />
                  <span>Agree 👍</span>
                </motion.button>

                <motion.button
                  type="button"
                  disabled={!activeVoterId}
                  whileTap={prefersReduced ? undefined : { scale: 0.96 }}
                  onClick={() => handleCastVote('disagree')}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold cursor-pointer transition-all disabled:opacity-50 ${
                    activeVoterChoice === 'disagree'
                      ? 'border-rose-600 bg-rose-600 text-white shadow-sm'
                      : 'border-rose-200 bg-white text-rose-800 hover:bg-rose-50'
                  }`}
                >
                  <ThumbsDown className="h-4 w-4" />
                  <span>Disagree 👎</span>
                </motion.button>

                <motion.button
                  type="button"
                  disabled={!activeVoterId}
                  whileTap={prefersReduced ? undefined : { scale: 0.96 }}
                  onClick={() => handleCastVote('not_sure')}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold cursor-pointer transition-all disabled:opacity-50 ${
                    activeVoterChoice === 'not_sure'
                      ? 'border-amber-500 bg-amber-500 text-white shadow-sm'
                      : 'border-amber-200 bg-white text-amber-800 hover:bg-amber-50'
                  }`}
                >
                  <HelpCircle className="h-4 w-4" />
                  <span>Not Sure 🤔</span>
                </motion.button>
              </div>

              {/* Voting Summary & Animated Stacked Progress Bar */}
              <div className="space-y-2.5 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <div className="flex flex-wrap items-center gap-3">
                    <span>
                      Total Members: <strong className="text-slate-900">{tally.totalMembers}</strong>
                    </span>
                    <span className="text-emerald-700 font-medium">Agree: {tally.agree}</span>
                    <span className="text-rose-700 font-medium">Disagree: {tally.disagree}</span>
                    <span className="text-amber-700 font-medium">Not Sure: {tally.notSure}</span>
                  </div>
                  <span className="font-semibold text-[#0F5C5C]">
                    Votes Received: {tally.responded} / {tally.totalMembers}
                  </span>
                </div>

                {/* Animated Stacked Bar */}
                <div className="h-2.5 w-full rounded-full bg-[#E7E5E0] overflow-hidden flex">
                  <motion.div
                    initial={false}
                    animate={{ width: `${tally.agreePct}%` }}
                    transition={
                      prefersReduced
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 180, damping: 24 }
                    }
                    className="h-full bg-emerald-500"
                    title={`Agree: ${tally.agree}`}
                  />
                  <motion.div
                    initial={false}
                    animate={{ width: `${tally.notSurePct}%` }}
                    transition={
                      prefersReduced
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 180, damping: 24 }
                    }
                    className="h-full bg-amber-400"
                    title={`Not Sure: ${tally.notSure}`}
                  />
                  <motion.div
                    initial={false}
                    animate={{ width: `${tally.disagreePct}%` }}
                    transition={
                      prefersReduced
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 180, damping: 24 }
                    }
                    className="h-full bg-rose-500"
                    title={`Disagree: ${tally.disagree}`}
                  />
                </div>
              </div>
            </div>

            {/* Member Vote Status List */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
                Member Vote Status
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {members.map((member) => {
                  const choice = activePoll.votes[member.id];
                  const isActiveVoter = member.id === activeVoterId;
                  return (
                    <div
                      key={member.id}
                      className={`flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 ${
                        isActiveVoter
                          ? 'border-[#0F5C5C]/40 bg-teal-50/35'
                          : 'border-[#ECE9E1] bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {member.avatarUrl ? (
                          <img
                            src={member.avatarUrl}
                            alt={member.name}
                            className="h-7 w-7 rounded-full object-cover border border-teal-100 shrink-0"
                          />
                        ) : (
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-50 text-[11px] font-semibold text-[#0F5C5C] border border-teal-100">
                            {getInitials(member.name)}
                          </div>
                        )}
                        <span className="text-xs font-semibold text-slate-900 truncate">
                          {member.name}
                        </span>
                      </div>

                      {choice === 'agree' && <Badge variant="success">Agree</Badge>}
                      {choice === 'disagree' && <Badge variant="danger">Disagree</Badge>}
                      {choice === 'not_sure' && <Badge variant="warning">Not Sure</Badge>}
                      {!choice && <Badge variant="default">Not Voted Yet</Badge>}
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      )}

      {/* Create Voting Poll Modal (Admin Only) */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Voting Poll"
        description="Add a destination or activity question for the group to vote on."
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="trip-voting-create-form">
              Create Poll
            </Button>
          </>
        }
      >
        <form id="trip-voting-create-form" onSubmit={handleCreatePoll} className="space-y-4">
          {createError && <AlertBanner variant="danger">{createError}</AlertBanner>}

          <Input
            label="Destination or Activity Name"
            placeholder="e.g. Tiger Hill Sunrise, Gangtok, River Rafting"
            value={newTarget}
            onChange={(e) => {
              setNewTarget(e.target.value);
              setCreateError(null);
            }}
            required
          />

          <Input
            label="Custom Question (optional)"
            placeholder={
              newTarget.trim()
                ? `Are you interested in ${newTarget.trim()} during this trip?`
                : 'Are you interested in visiting this destination?'
            }
            value={newQuestion}
            onChange={(e) => setNewQuestion(e.target.value)}
          />
        </form>
      </Modal>
    </Card>
  );
};
