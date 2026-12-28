import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Calculator,
  Check,
  Clock,
  Copy,
  Crown,
  Image as ImageIcon,
  Lock,
  Mail,
  Plus,
  Shield,
  Trash2,
  Unlock,
  UserCheck,
  UserPlus,
  Users,
  Vote,
} from 'lucide-react';
import type {
  PollCategory,
  Trip,
  TripMember,
  TripPoll,
  UserProfile,
} from '../../types';
import { calculateContributionSummary } from '../../lib/calculations';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  Select,
} from '../ui';
import { StaggerContainer, StaggerItem } from '../ui/motion';
import type { WorkspaceContext } from '../../services/workspaceAssistant';
import { TripVotingSection } from './TripVotingSection';

export interface CollaborationTabProps {
  trip: Trip;
  currentUser: UserProfile;
  isOrganizer: boolean;
  members: TripMember[];
  polls: TripPoll[];
  workspaceContext?: WorkspaceContext;
  onInviteMember: (member: {
    name: string;
    email: string;
    role: 'organizer' | 'member';
    avatarUrl?: string;
  }) => Promise<void>;
  onRemoveMember: (memberId: string) => Promise<void>;
  onUpdateMemberStatus: (memberId: string, status: 'accepted' | 'pending') => Promise<void>;
  onCreatePoll: (poll: {
    title: string;
    category: PollCategory;
    options: { label: string; description?: string }[];
  }) => Promise<void>;
  onVotePoll: (pollId: string, optionId: string) => Promise<void>;
  onTogglePollStatus: (pollId: string, status: 'open' | 'closed') => Promise<void>;
}

const POLL_CATEGORY_LABELS: Record<PollCategory, string> = {
  destination: 'Destination',
  hotel: 'Hotel',
  activity: 'Activity',
  dates: 'Dates',
  other: 'Other',
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const PRESET_AVATARS = [
  'https://api.dicebear.com/9.x/adventurer/svg?seed=Aarav',
  'https://api.dicebear.com/9.x/adventurer/svg?seed=Priya',
  'https://api.dicebear.com/9.x/adventurer/svg?seed=Rohan',
  'https://api.dicebear.com/9.x/adventurer/svg?seed=Meera',
  'https://api.dicebear.com/9.x/adventurer/svg?seed=Kabir',
];

function formatCurrency(amount: number, currency = 'INR'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
      minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    }).format(safe);
  } catch {
    return `${currency} ${safe.toLocaleString('en-IN', {
      maximumFractionDigits: 2,
    })}`;
  }
}

function getPaymentStatus(member: TripMember): 'paid' | 'partial' | 'unpaid' {
  if (member.paidAmount <= 0) return 'unpaid';
  if (member.pledgedAmount > 0 && member.paidAmount >= member.pledgedAmount) return 'paid';
  if (member.pledgedAmount === 0 && member.paidAmount > 0) return 'paid';
  return 'partial';
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const CollaborationTab: React.FC<CollaborationTabProps> = ({
  trip,
  currentUser,
  isOrganizer,
  members,
  polls,
  workspaceContext,
  onInviteMember,
  onRemoveMember,
  onUpdateMemberStatus,
  onCreatePoll,
  onVotePoll,
  onTogglePollStatus,
}) => {
  const currency = trip.currency || 'INR';
  const [copiedCode, setCopiedCode] = useState(false);
  const [calcMode, setCalcMode] = useState<'equal' | 'custom'>('equal');

  // Invite member modal
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'organizer' | 'member'>('member');
  const [inviteAvatarUrl, setInviteAvatarUrl] = useState('');
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviting, setInviting] = useState(false);
  const [memberActionId, setMemberActionId] = useState<string | null>(null);

  const contributionSummary = useMemo(
    () => calculateContributionSummary(members, trip.totalBudget),
    [members, trip.totalBudget]
  );

  // Create poll modal
  const [pollOpen, setPollOpen] = useState(false);
  const [pollTitle, setPollTitle] = useState('');
  const [pollCategory, setPollCategory] = useState<PollCategory>('activity');
  const [pollOptions, setPollOptions] = useState<Array<{ label: string; description: string }>>([
    { label: '', description: '' },
    { label: '', description: '' },
  ]);
  const [pollError, setPollError] = useState<string | null>(null);
  const [creatingPoll, setCreatingPoll] = useState(false);

  // Polls UI state
  const [pollFilter, setPollFilter] = useState<'all' | 'open' | 'closed'>('all');
  const [votingKey, setVotingKey] = useState<string | null>(null);
  const [togglingPollId, setTogglingPollId] = useState<string | null>(null);

  const currentMember = useMemo(
    () =>
      members.find(
        (m) =>
          m.userId === currentUser.id ||
          m.email.toLowerCase() === currentUser.email.toLowerCase()
      ),
    [members, currentUser]
  );

  const voterIds = useMemo(() => {
    const ids = new Set<string>([currentUser.id]);
    if (currentMember) ids.add(currentMember.id);
    return ids;
  }, [currentUser.id, currentMember]);

  const filteredPolls = useMemo(() => {
    if (pollFilter === 'all') return polls;
    return polls.filter((p) => p.status === pollFilter);
  }, [polls, pollFilter]);

  const organizerCount = useMemo(
    () => members.filter((m) => m.role === 'organizer').length,
    [members]
  );

  const handleCopyInviteCode = async () => {
    try {
      await navigator.clipboard.writeText(trip.inviteCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Fallback for non-HTTPS contexts
      setCopiedCode(false);
    }
  };

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = inviteName.trim();
    const trimmedEmail = inviteEmail.trim().toLowerCase();

    if (!trimmedName) {
      setInviteError('Please enter the member’s full name.');
      return;
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setInviteError('Please enter a valid email address.');
      return;
    }
    if (members.some((m) => m.email.toLowerCase() === trimmedEmail)) {
      setInviteError('A member with this email is already part of this trip.');
      return;
    }

    setInviteError(null);
    setInviting(true);
    try {
      await onInviteMember({
        name: trimmedName,
        email: trimmedEmail,
        role: inviteRole,
        avatarUrl: inviteAvatarUrl.trim() || undefined,
      });
      setInviteName('');
      setInviteEmail('');
      setInviteRole('member');
      setInviteAvatarUrl('');
      setInviteOpen(false);
    } catch (err) {
      setInviteError(err instanceof Error ? err.message : 'Failed to invite member.');
    } finally {
      setInviting(false);
    }
  };

  const handleToggleMemberStatus = async (member: TripMember) => {
    setMemberActionId(member.id);
    try {
      const nextStatus = member.inviteStatus === 'accepted' ? 'pending' : 'accepted';
      await onUpdateMemberStatus(member.id, nextStatus);
    } finally {
      setMemberActionId(null);
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    setMemberActionId(memberId);
    try {
      await onRemoveMember(memberId);
    } finally {
      setMemberActionId(null);
    }
  };

  const handleAddOptionRow = () => {
    setPollOptions((prev) => [...prev, { label: '', description: '' }]);
  };

  const handleRemoveOptionRow = (index: number) => {
    if (pollOptions.length <= 2) return;
    setPollOptions((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleCreatePollSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = pollTitle.trim();
    if (!trimmedTitle) {
      setPollError('Please enter a poll question or title.');
      return;
    }

    const cleanedOptions = pollOptions
      .map((opt) => ({
        label: opt.label.trim(),
        description: opt.description.trim() || undefined,
      }))
      .filter((opt) => opt.label.length > 0);

    if (cleanedOptions.length < 2) {
      setPollError('Please provide at least 2 poll options.');
      return;
    }

    setPollError(null);
    setCreatingPoll(true);
    try {
      await onCreatePoll({
        title: trimmedTitle,
        category: pollCategory,
        options: cleanedOptions,
      });
      setPollTitle('');
      setPollCategory('activity');
      setPollOptions([
        { label: '', description: '' },
        { label: '', description: '' },
      ]);
      setPollOpen(false);
    } catch (err) {
      setPollError(err instanceof Error ? err.message : 'Failed to create poll.');
    } finally {
      setCreatingPoll(false);
    }
  };

  const handleVote = async (pollId: string, optionId: string) => {
    const key = `${pollId}:${optionId}`;
    setVotingKey(key);
    try {
      await onVotePoll(pollId, optionId);
    } finally {
      setVotingKey(null);
    }
  };

  const handleTogglePollStatus = async (poll: TripPoll) => {
    setTogglingPollId(poll.id);
    try {
      await onTogglePollStatus(poll.id, poll.status === 'open' ? 'closed' : 'open');
    } finally {
      setTogglingPollId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Onboarding Group Profile Bar */}
      {workspaceContext && workspaceContext.journeyType !== 'standard' && (
        <Card className="border-[#0F5C5C]/25 bg-gradient-to-r from-teal-50/50 via-white to-amber-50/35">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#0F5C5C]" />
              <h3 className="text-sm font-bold text-slate-900 font-display">
                Onboarding Group Profile
              </h3>
              <Badge variant={workspaceContext.journeyType === 'unplanned' ? 'accent' : 'primary'}>
                {workspaceContext.journeyType === 'unplanned'
                  ? 'Unplanned AI Discovery'
                  : 'Planned Trip'}
              </Badge>
            </div>
            <span className="text-xs font-semibold text-[#0F5C5C]">
              Budget / Person: {formatCurrency(workspaceContext.budgetPerPerson, currency)}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="rounded-xl border border-[#E7E5E0] bg-white px-3 py-2">
              <p className="text-[10px] text-slate-500">Group Type</p>
              <p className="font-bold text-slate-900 mt-0.5">
                {workspaceContext.groupType || 'Group'}
              </p>
            </div>
            <div className="rounded-xl border border-[#E7E5E0] bg-white px-3 py-2">
              <p className="text-[10px] text-slate-500">Adults</p>
              <p className="font-bold text-slate-900 mt-0.5">
                {workspaceContext.adults ?? workspaceContext.travelersCount}
              </p>
            </div>
            <div className="rounded-xl border border-[#E7E5E0] bg-white px-3 py-2">
              <p className="text-[10px] text-slate-500">Children</p>
              <p className="font-bold text-slate-900 mt-0.5">
                {workspaceContext.children ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-[#E7E5E0] bg-white px-3 py-2">
              <p className="text-[10px] text-slate-500">Total Travelers</p>
              <p className="font-bold text-[#0F5C5C] mt-0.5">
                {workspaceContext.travelersCount}
              </p>
            </div>
          </div>

          {workspaceContext.unplannedOnboarding && (
            <div className="mt-3 pt-3 border-t border-[#ECE9E1] flex flex-wrap items-center gap-4 text-xs">
              {workspaceContext.unplannedOnboarding.travelMethods.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-slate-500 font-medium">Transport:</span>
                  {workspaceContext.unplannedOnboarding.travelMethods.map((m) => (
                    <Badge key={m} variant="accent">
                      {m}
                    </Badge>
                  ))}
                </div>
              )}
              {workspaceContext.unplannedOnboarding.interests.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-slate-500 font-medium">Interests:</span>
                  {workspaceContext.unplannedOnboarding.interests.slice(0, 6).map((i) => (
                    <Badge key={i} variant="primary">
                      {i}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          )}
        </Card>
      )}

      {/* Members & Invite Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Invite Code Card */}
        <Card className="lg:col-span-4 flex flex-col justify-between bg-gradient-to-br from-[#0F5C5C] to-[#0B4646] text-white border-transparent">
          <div>
            <div className="flex items-center gap-2 text-teal-100 text-xs font-semibold uppercase tracking-wider">
              <Users className="h-4 w-4" />
              Shareable Invite Code
            </div>
            <h3 className="mt-2 text-lg font-semibold font-display">
              Invite friends to {trip.title}
            </h3>
            <p className="mt-1 text-xs text-teal-100/90 leading-relaxed">
              Share this code with your travel group so they can join the trip, vote on polls,
              and track shared expenses.
            </p>

            <div className="mt-5 flex items-center justify-between gap-2 rounded-xl bg-white/10 border border-white/20 px-4 py-3">
              <span className="font-mono text-lg font-bold tracking-widest text-white">
                {trip.inviteCode}
              </span>
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={handleCopyInviteCode}
                className="inline-flex items-center justify-center min-w-[84px] gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#0F5C5C] hover:bg-teal-50 cursor-pointer overflow-hidden"
              >
                <AnimatePresence mode="wait" initial={false}>
                  {copiedCode ? (
                    <motion.span
                      key="copied"
                      initial={{ opacity: 0, scale: 0.8, y: 4 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.8, y: -4 }}
                      transition={{ duration: 0.16 }}
                      className="inline-flex items-center gap-1 text-emerald-700"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Copied!
                    </motion.span>
                  ) : (
                    <motion.span
                      key="copy"
                      initial={{ opacity: 0, scale: 0.8, y: 4 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.8, y: -4 }}
                      transition={{ duration: 0.16 }}
                      className="inline-flex items-center gap-1"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-white/15 flex items-center justify-between text-xs text-teal-100">
            <span>
              {members.filter((m) => m.inviteStatus === 'accepted').length} accepted •{' '}
              {members.filter((m) => m.inviteStatus === 'pending').length} pending
            </span>
            {isOrganizer && (
              <button
                type="button"
                onClick={() => {
                  setInviteError(null);
                  setInviteOpen(true);
                }}
                className="inline-flex items-center gap-1 font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Add Member
              </button>
            )}
          </div>
        </Card>

        {/* Trip Members List */}
        <Card className="lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 font-display">
                Trip Members ({members.length})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Manage group participants, roles, and invitation statuses.
              </p>
            </div>
            {isOrganizer && (
              <Button
                size="sm"
                onClick={() => {
                  setInviteError(null);
                  setInviteOpen(true);
                }}
                leftIcon={<UserPlus className="h-4 w-4" />}
              >
                Invite Member
              </Button>
            )}
          </div>

          <div className="divide-y divide-[#F1EFE9]">
            {members.map((member) => {
              const isSelf =
                member.userId === currentUser.id ||
                member.email.toLowerCase() === currentUser.email.toLowerCase();
              const canRemove =
                isOrganizer && !isSelf && !(member.role === 'organizer' && organizerCount <= 1);
              const busy = memberActionId === member.id;
              const payStatus = getPaymentStatus(member);

              return (
                <div
                  key={member.id}
                  className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {member.avatarUrl ? (
                      <img
                        src={member.avatarUrl}
                        alt={member.name}
                        className="h-10 w-10 shrink-0 rounded-full object-cover border border-teal-100 bg-teal-50"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-50 text-sm font-semibold text-[#0F5C5C] border border-teal-100">
                        {getInitials(member.name)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {member.name}
                          {isSelf && (
                            <span className="ml-1 text-xs font-normal text-slate-400">
                              (You)
                            </span>
                          )}
                        </p>
                        <Badge variant={member.role === 'organizer' ? 'primary' : 'default'}>
                          {member.role === 'organizer' && <Shield className="h-3 w-3" />}
                          {member.role === 'organizer' ? 'Group Administrator' : 'Member'}
                        </Badge>
                        <Badge
                          variant={
                            payStatus === 'paid'
                              ? 'success'
                              : payStatus === 'partial'
                                ? 'warning'
                                : 'danger'
                          }
                        >
                          {payStatus === 'paid'
                            ? 'Paid'
                            : payStatus === 'partial'
                              ? 'Partial'
                              : 'Unpaid'}
                        </Badge>
                        {member.inviteStatus === 'pending' && (
                          <Badge variant="warning">
                            <Clock className="h-3 w-3" />
                            Pending Invite
                          </Badge>
                        )}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1 truncate">
                          <Mail className="h-3 w-3 text-slate-400 shrink-0" />
                          {member.email}
                        </span>
                        <span className="font-medium text-slate-700">
                          Contribution: {formatCurrency(member.paidAmount, currency)} /{' '}
                          {formatCurrency(member.pledgedAmount, currency)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {isOrganizer && (
                    <div className="flex items-center gap-2">
                      {member.inviteStatus === 'pending' ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={() => handleToggleMemberStatus(member)}
                          leftIcon={<UserCheck className="h-3.5 w-3.5 text-emerald-600" />}
                        >
                          Mark Accepted
                        </Button>
                      ) : (
                        !isSelf && (
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={busy}
                            onClick={() => handleToggleMemberStatus(member)}
                          >
                            Set Pending
                          </Button>
                        )
                      )}

                      {canRemove && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleRemoveMember(member.id)}
                          aria-label={`Remove ${member.name}`}
                          title="Remove member"
                          className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Trip Voting Section (Local Demo) */}
      <TripVotingSection
        trip={trip}
        members={members}
        currentUser={currentUser}
        isOrganizer={isOrganizer}
        destinations={workspaceContext?.destinations}
      />

      {/* Equal vs Custom Contribution Calculator (Module 3) */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 font-display flex items-center gap-2">
              <Calculator className="h-4 w-4 text-[#0F5C5C]" />
              Contribution Calculator
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare equal per-person budget sharing vs individual custom contributions.
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-[#E2DFD7] bg-[#FAFAF8] p-1">
            <button
              type="button"
              onClick={() => setCalcMode('equal')}
              className={`px-3 py-1 text-xs font-medium rounded-lg cursor-pointer ${
                calcMode === 'equal'
                  ? 'bg-[#0F5C5C] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Equal Contribution
            </button>
            <button
              type="button"
              onClick={() => setCalcMode('custom')}
              className={`px-3 py-1 text-xs font-medium rounded-lg cursor-pointer ${
                calcMode === 'custom'
                  ? 'bg-[#0F5C5C] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Custom Contribution
            </button>
          </div>
        </div>

        {calcMode === 'equal' ? (
          <div className="rounded-xl border border-teal-200/70 bg-teal-50/40 p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0F5C5C]">
                Equal Split Formula
              </p>
              <p className="mt-1 text-base font-bold text-slate-900 font-display">
                {formatCurrency(trip.totalBudget, currency)} ÷ {Math.max(1, members.length)}{' '}
                {members.length === 1 ? 'member' : 'members'} ={' '}
                <span className="text-[#0F5C5C]">
                  {formatCurrency(contributionSummary.equalTargetPerMember, currency)} / person
                </span>
              </p>
            </div>
            <div className="text-right text-xs text-slate-600">
              <p>
                Total Paid:{' '}
                <strong className="text-emerald-700">
                  {formatCurrency(contributionSummary.totalPaid, currency)}
                </strong>
              </p>
              <p>
                Remaining to Collect:{' '}
                <strong className="text-slate-900">
                  {formatCurrency(contributionSummary.remainingToCollect, currency)}
                </strong>
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {members.map((m) => {
                const status = getPaymentStatus(m);
                return (
                  <div
                    key={m.id}
                    className="rounded-xl border border-[#ECE9E1] bg-[#FAFAF8] px-3.5 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{m.name}</p>
                      <p className="text-xs text-slate-500">
                        Paid {formatCurrency(m.paidAmount, currency)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold text-[#0F5C5C]">
                        {formatCurrency(m.pledgedAmount, currency)}
                      </p>
                      <span
                        className={`text-[10px] font-semibold uppercase ${
                          status === 'paid'
                            ? 'text-emerald-600'
                            : status === 'partial'
                              ? 'text-amber-600'
                              : 'text-rose-600'
                        }`}
                      >
                        {status}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
              <span>
                Total Custom Pledged:{' '}
                <strong className="text-slate-900">
                  {formatCurrency(contributionSummary.totalPledged, currency)}
                </strong>
              </span>
              <span>
                Trip Budget:{' '}
                <strong className="text-slate-900">
                  {formatCurrency(trip.totalBudget, currency)}
                </strong>
              </span>
            </div>
          </div>
        )}
      </Card>

      {/* Group Polls & Voting Section (FR-25, FR-26, FR-27) */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-slate-900 font-display flex items-center gap-2">
              <Vote className="h-5 w-5 text-[#0F5C5C]" />
              Group Polls & Decisions
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Vote together on destinations, stays, dates, and weekend activities.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="inline-flex rounded-xl border border-[#E2DFD7] bg-white p-1">
              {(['all', 'open', 'closed'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setPollFilter(tab)}
                  className={`px-3 py-1 text-xs font-medium rounded-lg capitalize cursor-pointer ${
                    pollFilter === tab
                      ? 'bg-[#0F5C5C] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <Button
              size="sm"
              onClick={() => {
                setPollError(null);
                setPollOpen(true);
              }}
              leftIcon={<Plus className="h-4 w-4" />}
            >
              Create Poll
            </Button>
          </div>
        </div>

        {filteredPolls.length === 0 ? (
          <EmptyState
            icon={<Vote className="h-6 w-6" />}
            title={pollFilter === 'all' ? 'No group polls yet' : `No ${pollFilter} polls`}
            description="Create a poll to gather quick consensus from your travel group on stays, routes, or activities."
            action={
              <Button
                size="sm"
                onClick={() => {
                  setPollError(null);
                  setPollOpen(true);
                }}
                leftIcon={<Plus className="h-4 w-4" />}
              >
                Create First Poll
              </Button>
            }
          />
        ) : (
          <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredPolls.map((poll) => {
              const totalVotes = poll.options.reduce((sum, opt) => sum + opt.votes.length, 0);
              const maxVotes = Math.max(0, ...poll.options.map((opt) => opt.votes.length));
              const isOpen = poll.status === 'open';

              return (
                <StaggerItem key={poll.id}>
                  <Card interactive className="flex flex-col justify-between h-full">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="accent">{POLL_CATEGORY_LABELS[poll.category]}</Badge>
                            <Badge variant={isOpen ? 'success' : 'default'}>
                              {isOpen ? 'Open' : 'Closed'}
                            </Badge>
                          </div>
                          <h4 className="text-base font-semibold text-slate-900 font-display">
                            {poll.title}
                          </h4>
                        </div>

                        {isOrganizer && (
                          <Button
                            size="sm"
                            variant="ghost"
                            loading={togglingPollId === poll.id}
                            onClick={() => handleTogglePollStatus(poll)}
                            leftIcon={
                              isOpen ? (
                                <Lock className="h-3.5 w-3.5" />
                              ) : (
                                <Unlock className="h-3.5 w-3.5" />
                              )
                            }
                          >
                            {isOpen ? 'Close' : 'Reopen'}
                          </Button>
                        )}
                      </div>

                      <div className="mt-4 space-y-2.5">
                        {poll.options.map((option) => {
                          const voteCount = option.votes.length;
                          const pct =
                            totalVotes > 0 ? Math.round((voteCount / totalVotes) * 100) : 0;
                          const isLeading = maxVotes > 0 && voteCount === maxVotes;
                          const userVoted = option.votes.some((v) => voterIds.has(v));
                          const isVotingThis = votingKey === `${poll.id}:${option.id}`;

                          return (
                            <motion.button
                              key={option.id}
                              type="button"
                              whileTap={isOpen ? { scale: 0.985 } : undefined}
                              disabled={!isOpen || Boolean(votingKey)}
                              onClick={() => handleVote(poll.id, option.id)}
                              className={`w-full text-left rounded-xl border p-3 transition-colors relative overflow-hidden ${
                                isOpen ? 'cursor-pointer' : 'cursor-default opacity-90'
                              } ${
                                userVoted
                                  ? 'border-[#0F5C5C] bg-teal-50/40 ring-1 ring-[#0F5C5C]/20'
                                  : isLeading
                                    ? 'border-amber-300 bg-amber-50/30'
                                    : 'border-[#E7E5E0] bg-white hover:border-slate-300'
                              }`}
                            >
                              {/* Spring-animated percentage fill */}
                              <motion.div
                                initial={false}
                                animate={{ width: `${pct}%` }}
                                transition={{ type: 'spring', stiffness: 180, damping: 24 }}
                                className={`absolute inset-y-0 left-0 ${
                                  userVoted
                                    ? 'bg-[#0F5C5C]/12'
                                    : isLeading
                                      ? 'bg-amber-400/15'
                                      : 'bg-slate-200/40'
                                }`}
                              />

                              <div className="relative flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="text-sm font-semibold text-slate-900">
                                      {option.label}
                                    </span>
                                    {userVoted && (
                                      <Badge variant="primary" className="text-[10px] py-0 px-1.5">
                                        <Check className="h-2.5 w-2.5" />
                                        Your vote
                                      </Badge>
                                    )}
                                    <AnimatePresence>
                                      {isLeading && (
                                        <motion.span
                                          layout
                                          initial={{ opacity: 0, scale: 0.8 }}
                                          animate={{ opacity: 1, scale: 1 }}
                                          exit={{ opacity: 0, scale: 0.8 }}
                                          transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                                        >
                                          <Badge variant="accent" className="text-[10px] py-0 px-1.5">
                                            <Crown className="h-2.5 w-2.5" />
                                            Leading
                                          </Badge>
                                        </motion.span>
                                      )}
                                    </AnimatePresence>
                                  </div>
                                  {option.description && (
                                    <p className="mt-0.5 text-xs text-slate-500">
                                      {option.description}
                                    </p>
                                  )}
                                </div>

                                <div className="text-right shrink-0">
                                  <p className="text-sm font-bold text-slate-900">
                                    {isVotingThis ? '...' : `${pct}%`}
                                  </p>
                                  <p className="text-[11px] text-slate-500">
                                    {voteCount} {voteCount === 1 ? 'vote' : 'votes'}
                                  </p>
                                </div>
                              </div>
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#ECE9E1] flex items-center justify-between text-xs text-slate-500">
                      <span>
                        {totalVotes} total {totalVotes === 1 ? 'vote' : 'votes'}
                      </span>
                      <span>
                        {isOpen
                          ? 'Click an option to vote or change vote'
                          : 'Voting closed by organizer'}
                      </span>
                    </div>
                  </Card>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        )}
      </div>

      {/* Invite Member Modal */}
      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Add / Invite Trip Member"
        description="Add a travel companion to collaborate on planning, polls, and expenses."
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setInviteOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="invite-member-form" loading={inviting}>
              Send Invite
            </Button>
          </>
        }
      >
        <form id="invite-member-form" onSubmit={handleInviteSubmit} className="space-y-4">
          {inviteError && <AlertBanner variant="danger">{inviteError}</AlertBanner>}

          <Input
            label="Full Name"
            placeholder="e.g. Rohan Sharma"
            value={inviteName}
            onChange={(e) => setInviteName(e.target.value)}
            required
          />

          <Input
            label="Email Address"
            type="email"
            placeholder="e.g. rohan@example.com"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            required
          />

          <Select
            label="Role"
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value as 'organizer' | 'member')}
            options={[
              { value: 'member', label: 'Member' },
              { value: 'organizer', label: 'Group Administrator' },
            ]}
          />

          <div className="space-y-2">
            <Input
              label="Profile Image URL (optional)"
              placeholder="https://..."
              value={inviteAvatarUrl}
              onChange={(e) => setInviteAvatarUrl(e.target.value)}
              leftIcon={<ImageIcon className="h-4 w-4" />}
            />
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-500">Quick avatars:</span>
              {PRESET_AVATARS.map((url, idx) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setInviteAvatarUrl(url)}
                  className={`h-8 w-8 rounded-full overflow-hidden border-2 cursor-pointer transition-transform hover:scale-105 ${
                    inviteAvatarUrl === url ? 'border-[#0F5C5C]' : 'border-[#E2DFD7]'
                  }`}
                  title={`Select avatar ${idx + 1}`}
                >
                  <img src={url} alt={`Avatar ${idx + 1}`} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        </form>
      </Modal>

      {/* Create Poll Modal */}
      <Modal
        open={pollOpen}
        onClose={() => setPollOpen(false)}
        title="Create Group Poll"
        description="Ask your group to vote on an upcoming trip decision."
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setPollOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="create-poll-form" loading={creatingPoll}>
              Create Poll
            </Button>
          </>
        }
      >
        <form id="create-poll-form" onSubmit={handleCreatePollSubmit} className="space-y-4">
          {pollError && <AlertBanner variant="danger">{pollError}</AlertBanner>}

          <Input
            label="Poll Question"
            placeholder="e.g. Which homestay should we book for Saturday night?"
            value={pollTitle}
            onChange={(e) => setPollTitle(e.target.value)}
            required
          />

          <Select
            label="Category"
            value={pollCategory}
            onChange={(e) => setPollCategory(e.target.value as PollCategory)}
            options={(Object.keys(POLL_CATEGORY_LABELS) as PollCategory[]).map((cat) => ({
              value: cat,
              label: POLL_CATEGORY_LABELS[cat],
            }))}
          />

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-slate-700">
                Options (minimum 2)
              </label>
              <Button
                size="sm"
                variant="ghost"
                onClick={handleAddOptionRow}
                leftIcon={<Plus className="h-3.5 w-3.5" />}
              >
                Add Option
              </Button>
            </div>

            {pollOptions.map((opt, index) => (
              <div
                key={index}
                className="rounded-xl border border-[#ECE9E1] bg-[#FAFAF8] p-3 space-y-2"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder={`Option ${index + 1} label *`}
                    value={opt.label}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPollOptions((prev) =>
                        prev.map((item, idx) =>
                          idx === index ? { ...item, label: val } : item
                        )
                      );
                    }}
                    className="flex-1 h-9 rounded-lg border border-[#E2DFD7] bg-white px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0D9488]/25 focus:border-[#0D9488]"
                  />
                  {pollOptions.length > 2 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveOptionRow(index)}
                      aria-label={`Remove option ${index + 1}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  placeholder="Optional short note (e.g. INR 4,500/night, includes breakfast)"
                  value={opt.description}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPollOptions((prev) =>
                      prev.map((item, idx) =>
                        idx === index ? { ...item, description: val } : item
                      )
                    );
                  }}
                  className="w-full h-8 rounded-lg border border-[#E2DFD7] bg-white px-3 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0D9488]/25 focus:border-[#0D9488]"
                />
              </div>
            ))}
          </div>
        </form>
      </Modal>
    </div>
  );
};
