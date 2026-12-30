import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Bell,
  Check,
  CheckCheck,
  Compass,
  LayoutDashboard,
  MapPin,
  Menu,
  Settings,
  Sparkles,
  UserPlus,
  Vote,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { GlassControls } from '../../context/GlassThemeContext';
import { useToast } from '../../context/ToastContext';
import * as dataService from '../../services/dataService';
import type { AppNotification, NotificationType, Trip } from '../../types';
import { Badge } from '../ui';

interface AppLayoutProps {
  children: React.ReactNode;
  title?: string;
}

function getInitials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'W'
  );
}

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function NotificationIcon({ type }: { type: NotificationType }) {
  switch (type) {
    case 'invite':
      return <UserPlus className="h-4 w-4 text-sky-500" />;
    case 'vote':
      return <Vote className="h-4 w-4 text-amber-500" />;
    case 'expense':
    case 'budget':
      return <Wallet className="h-4 w-4 text-emerald-500" />;
    case 'itinerary':
      return <Sparkles className="h-4 w-4 text-[var(--gw-accent)]" />;
    default:
      return <MapPin className="h-4 w-4 text-[var(--gw-accent)]" />;
  }
}

export const AppLayout: React.FC<AppLayoutProps> = ({ children, title }) => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [hoveredRailKey, setHoveredRailKey] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [quickTrips, setQuickTrips] = useState<Trip[]>([]);
  const popoverRef = useRef<HTMLDivElement>(null);

  const loadSidebarAndNotifs = useCallback(async () => {
    const [notifs, trips] = await Promise.all([
      dataService.getNotifications(user.id),
      dataService.getUserTrips(user.id),
    ]);
    setNotifications(notifs);
    setQuickTrips(trips.slice(0, 6));
  }, [user.id]);

  useEffect(() => {
    void loadSidebarAndNotifs();
  }, [loadSidebarAndNotifs, location.pathname]);

  useEffect(() => {
    if (!notifOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [notifOpen]);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const latestTrip = quickTrips[0];
  const isTripRoute = location.pathname.startsWith('/trips/');

  const handleMarkRead = async (notif: AppNotification) => {
    if (!notif.read) {
      await dataService.markNotificationRead(notif.id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n))
      );
    }
    if (notif.tripId) {
      setNotifOpen(false);
      navigate(`/trips/${notif.tripId}`);
    }
  };

  const handleMarkAllRead = async () => {
    await dataService.markAllNotificationsRead(user.id);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    showToast('All notifications marked as read.', 'info');
  };

  const navItems = [
    { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
    { label: 'Guided Planner', to: '/plan-mode', icon: Sparkles },
    { label: 'Profile & Preferences', to: '/account', icon: Settings },
  ];

  const renderDrawerContent = () => (
    <div className="flex h-full flex-col glass-popover rounded-r-[24px] rounded-l-none border-l-0">
      <div className="flex items-center justify-between px-5 h-16 border-b border-[var(--gw-divider)]">
        <Link
          to="/dashboard"
          onClick={() => setDrawerOpen(false)}
          className="flex items-center gap-2.5"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[var(--gw-brand)] text-[var(--gw-brand-ink)] shadow-xs">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-base font-bold tracking-tight text-[var(--gw-ink)] font-display leading-none">
              Weekora
            </span>
            <span className="text-[11px] font-medium text-[var(--gw-muted)]">
              Weekend Planner
            </span>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="rounded-lg p-1.5 text-[var(--gw-muted)] hover:bg-[var(--gw-rail-active)] hover:text-[var(--gw-ink)] cursor-pointer"
          aria-label="Close navigation drawer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setDrawerOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  active
                    ? 'bg-[var(--gw-rail-active)] text-[var(--gw-ink)] font-semibold'
                    : 'text-[var(--gw-muted)] hover:bg-[var(--gw-rail-active)] hover:text-[var(--gw-ink)]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div>
          <div className="px-3 mb-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--gw-muted)]">
              Active Trips
            </span>
            <span className="text-[11px] text-[var(--gw-muted)]">{quickTrips.length}</span>
          </div>
          {quickTrips.length === 0 ? (
            <p className="px-3 text-xs text-[var(--gw-muted)]">No trips yet.</p>
          ) : (
            <div className="space-y-1">
              {quickTrips.map((trip) => {
                const active = location.pathname === `/trips/${trip.id}`;
                return (
                  <Link
                    key={trip.id}
                    to={`/trips/${trip.id}`}
                    onClick={() => setDrawerOpen(false)}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-all ${
                      active
                        ? 'bg-[var(--gw-brand)] text-[var(--gw-brand-ink)] font-medium'
                        : 'text-[var(--gw-muted)] hover:bg-[var(--gw-rail-active)] hover:text-[var(--gw-ink)]'
                    }`}
                  >
                    <MapPin className="h-3.5 w-3.5 shrink-0 opacity-85" />
                    <span className="truncate">{trip.title}</span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="p-3 border-t border-[var(--gw-divider)]">
        <Link
          to="/account"
          onClick={() => setDrawerOpen(false)}
          className="flex items-center gap-3 rounded-xl p-2 hover:bg-[var(--gw-rail-active)] transition-colors"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--gw-brand)] text-xs font-bold text-[var(--gw-brand-ink)]">
            {getInitials(user.fullName)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-[var(--gw-ink)]">
              {user.fullName}
            </p>
            <p className="truncate text-xs text-[var(--gw-muted)]">{user.email}</p>
          </div>
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-transparent text-[var(--gw-ink)]">
      {/* Centered Floating Glass Workspace Shell */}
      <div className="max-w-[1320px] mx-auto px-3 sm:px-6 py-4 sm:py-7 min-h-screen flex flex-col">
        {/* Floating Glass Topbar */}
        <motion.header
          initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            prefersReduced
              ? { duration: 0 }
              : { duration: 0.34, ease: [0.22, 1, 0.36, 1] }
          }
          className="gw-glass rounded-[20px] h-[62px] px-3.5 sm:px-5 mb-4 flex items-center justify-between gap-3 relative z-30"
        >
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden rounded-xl p-2 text-[var(--gw-ink)] hover:bg-[var(--gw-rail-active)] cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link to="/dashboard" className="flex items-center gap-2.5 shrink-0 group">
              <motion.div
                whileHover={prefersReduced ? undefined : { rotate: 180 }}
                transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-[var(--gw-brand)] text-[var(--gw-brand-ink)] shadow-xs"
              >
                <Compass className="h-4 w-4" />
              </motion.div>
              <span className="text-base font-bold tracking-tight text-[var(--gw-ink)] font-display">
                Weekora
              </span>
            </Link>

            <span
              className="hidden sm:inline-block h-4 w-px bg-[var(--gw-divider)]"
              aria-hidden="true"
            />
            <span className="hidden sm:inline-block text-xs sm:text-sm font-medium text-[var(--gw-muted)] truncate max-w-[240px]">
              {title || 'Weekend Planner'}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Live Adjustable Glass Controls + Light/Dark Toggle */}
            <GlassControls />

            {/* Notifications Bell Popover */}
            <div className="relative" ref={popoverRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  void loadSidebarAndNotifs();
                }}
                aria-label="Notifications"
                className="relative rounded-xl p-2 text-[var(--gw-ink)] hover:bg-[var(--gw-rail-active)] cursor-pointer active:scale-95"
              >
                <Bell className="h-[18px] w-[18px]" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--gw-brand)] px-1 text-[10px] font-bold text-[var(--gw-brand-ink)] animate-pulse-soft shadow-xs">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    key="notifications-popover"
                    initial={
                      prefersReduced
                        ? { opacity: 1 }
                        : { opacity: 0, scale: 0.94, y: -6 }
                    }
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={
                      prefersReduced
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.95, y: -6 }
                    }
                    transition={
                      prefersReduced
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 450, damping: 30 }
                    }
                    className="origin-top-right absolute right-0 mt-2 w-80 sm:w-96 glass-popover overflow-hidden z-50"
                  >
                    <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--gw-divider)]">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[var(--gw-ink)]">
                          Notifications
                        </span>
                        {unreadCount > 0 && (
                          <Badge variant="accent">{unreadCount} new</Badge>
                        )}
                      </div>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--gw-accent)] hover:underline cursor-pointer"
                        >
                          <CheckCheck className="h-3.5 w-3.5" />
                          Mark all read
                        </button>
                      )}
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-[var(--gw-divider)]">
                      {notifications.length === 0 ? (
                        <div className="px-4 py-8 text-center text-sm text-[var(--gw-muted)]">
                          You’re all caught up!
                        </div>
                      ) : (
                        notifications.map((notif) => (
                          <button
                            key={notif.id}
                            type="button"
                            onClick={() => void handleMarkRead(notif)}
                            className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-[var(--gw-rail-active)] cursor-pointer ${
                              notif.read ? 'opacity-70' : ''
                            }`}
                          >
                            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--gw-rail-active)]">
                              <NotificationIcon type={notif.type} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-xs font-semibold text-[var(--gw-ink)] truncate">
                                  {notif.title}
                                </p>
                                <span className="text-[10px] text-[var(--gw-muted)] shrink-0">
                                  {formatRelativeTime(notif.createdAt)}
                                </span>
                              </div>
                              <p className="mt-0.5 text-xs text-[var(--gw-muted)] line-clamp-2">
                                {notif.message}
                              </p>
                            </div>
                            {!notif.read && (
                              <span
                                title="Unread"
                                className="mt-1.5 h-2 w-2 rounded-full bg-[var(--gw-brand)] shrink-0 animate-pulse-soft"
                              />
                            )}
                            {notif.read && (
                              <Check className="mt-1 h-3.5 w-3.5 text-[var(--gw-muted)] shrink-0" />
                            )}
                          </button>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* User Avatar Quick Link */}
            <Link
              to="/account"
              title={user.fullName}
              className="flex items-center gap-2 glass-pill pl-1 pr-2.5 py-1 hover:bg-[var(--gw-rail-active)] transition-all"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--gw-brand)] text-xs font-semibold text-[var(--gw-brand-ink)]">
                {getInitials(user.fullName)}
              </div>
              <span className="hidden md:inline text-xs font-medium text-[var(--gw-ink)] max-w-[110px] truncate">
                {user.fullName}
              </span>
            </Link>
          </div>
        </motion.header>

        {/* Stage: Floating Glass Icon Rail + Floating Rounded Main Glass Stage */}
        <div className="flex gap-4 items-start flex-1">
          {/* Desktop Floating Glass Capsule Rail (Reference Pill Design) */}
          <aside
            aria-label="Primary navigation rail"
            className="hidden lg:flex flex-col items-center gap-3 w-[58px] p-[6px] rounded-full sticky top-6 mt-8 flex-none z-20 border border-white/15 bg-[#0A0C0B]/75 backdrop-blur-2xl shadow-[0_18px_40px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(250,247,242,0.18)]"
          >
            {(
              [
                {
                  key: 'dashboard',
                  to: '/dashboard',
                  label: 'Dashboard',
                  active: location.pathname === '/dashboard',
                  icon: LayoutDashboard,
                },
                {
                  key: 'plan-mode',
                  to: '/plan-mode',
                  label: 'Guided Planner',
                  active: location.pathname === '/plan-mode',
                  icon: Sparkles,
                },
                {
                  key: 'trips',
                  to: null,
                  label: 'Active Trips',
                  active: isTripRoute,
                  icon: MapPin,
                },
                {
                  key: 'account',
                  to: '/account',
                  label: 'Profile',
                  active: location.pathname === '/account',
                  icon: Settings,
                },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const isHovered = hoveredRailKey === item.key;

              const inner = (
                <>
                  {item.active && (
                    <motion.span
                      layoutId="gwRailActiveOrb"
                      transition={
                        prefersReduced
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 420, damping: 28, mass: 0.75 }
                      }
                      className="absolute inset-0 rounded-full bg-[#FAF7F2] shadow-[0_6px_18px_rgba(0,0,0,0.28)]"
                    />
                  )}
                  <motion.span
                    animate={
                      prefersReduced
                        ? undefined
                        : { scale: item.active ? 1.06 : 1 }
                    }
                    transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                    className="relative z-10 inline-flex items-center justify-center"
                  >
                    <Icon className="h-[19px] w-[19px]" strokeWidth={item.active ? 2.1 : 1.85} />
                  </motion.span>
                </>
              );

              const targetClass = `relative flex h-[46px] w-[46px] items-center justify-center rounded-full transition-colors duration-200 cursor-pointer ${
                item.active
                  ? 'text-[#0A0C0B]'
                  : 'text-[#E8E3D9]/75 hover:text-[#FAF7F2]'
              }`;

              return (
                <div
                  key={item.key}
                  className="relative flex items-center"
                  onMouseEnter={() => setHoveredRailKey(item.key)}
                  onMouseLeave={() => setHoveredRailKey(null)}
                >
                  {item.to ? (
                    <motion.div
                      whileHover={prefersReduced ? undefined : { scale: 1.1 }}
                      whileTap={prefersReduced ? undefined : { scale: 0.92 }}
                      transition={{ type: 'spring', stiffness: 440, damping: 24 }}
                    >
                      <Link
                        to={item.to}
                        aria-label={item.label}
                        className={targetClass}
                      >
                        {inner}
                      </Link>
                    </motion.div>
                  ) : (
                    <motion.button
                      type="button"
                      onClick={() => setDrawerOpen(true)}
                      aria-label={item.label}
                      whileHover={prefersReduced ? undefined : { scale: 1.1 }}
                      whileTap={prefersReduced ? undefined : { scale: 0.92 }}
                      transition={{ type: 'spring', stiffness: 440, damping: 24 }}
                      className={targetClass}
                    >
                      {inner}
                    </motion.button>
                  )}

                  {/* Animated Right-Side Glass Tooltip Pill */}
                  <AnimatePresence>
                    {isHovered && (
                      <motion.span
                        key={`tooltip-${item.key}`}
                        role="tooltip"
                        initial={
                          prefersReduced
                            ? { opacity: 1 }
                            : { opacity: 0, x: -4, scale: 0.96 }
                        }
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        exit={
                          prefersReduced
                            ? { opacity: 0 }
                            : { opacity: 0, x: -4, scale: 0.96 }
                        }
                        transition={
                          prefersReduced
                            ? { duration: 0 }
                            : { duration: 0.16, ease: [0.22, 1, 0.36, 1] }
                        }
                        className="pointer-events-none absolute left-[calc(100%+12px)] z-40 whitespace-nowrap rounded-full glass-popover px-3 py-1.5 text-xs font-medium text-[var(--gw-ink)] shadow-lg"
                      >
                        {item.label}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </aside>

          {/* Floating Rounded Main Glass Stage */}
          <main className="flex-1 min-w-0 gw-glass rounded-[24px] sm:rounded-[27px] p-4 sm:p-7 pb-8 relative flex flex-col">
            <div className="flex-1">{children}</div>

            {/* Floating Bottom Glass Dock */}
            <nav
              aria-label="Quick workspace dock"
              className="hidden md:flex items-center gap-1 rounded-full p-1.5 gw-glass sticky bottom-4 mx-auto w-fit mt-8 z-20"
            >
              {[
                {
                  key: 'dock-dashboard',
                  to: '/dashboard',
                  label: 'Dashboard',
                  active: location.pathname === '/dashboard',
                  icon: LayoutDashboard,
                },
                {
                  key: 'dock-planner',
                  to: '/plan-mode',
                  label: 'Guided Planner',
                  active: location.pathname === '/plan-mode',
                  icon: Sparkles,
                },
                ...(latestTrip
                  ? [
                      {
                        key: 'dock-trip',
                        to: `/trips/${latestTrip.id}`,
                        label: latestTrip.title,
                        active: isTripRoute,
                        icon: MapPin,
                      },
                    ]
                  : []),
                {
                  key: 'dock-profile',
                  to: '/account',
                  label: 'Profile',
                  active: location.pathname === '/account',
                  icon: Settings,
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.key}
                    whileHover={prefersReduced ? undefined : { y: -2 }}
                    whileTap={prefersReduced ? undefined : { scale: 0.96 }}
                    className="relative"
                  >
                    <Link
                      to={item.to}
                      className={`relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors max-w-[190px] ${
                        item.active
                          ? 'text-[var(--gw-brand-ink)]'
                          : 'text-[var(--gw-ink)] hover:bg-[var(--gw-rail-active)]'
                      }`}
                    >
                      {item.active && (
                        <motion.span
                          layoutId="gwDockActive"
                          transition={
                            prefersReduced
                              ? { duration: 0 }
                              : { type: 'spring', stiffness: 420, damping: 32 }
                          }
                          className="absolute inset-0 rounded-full bg-[var(--gw-brand)] shadow-xs"
                        />
                      )}
                      <Icon className="relative z-10 h-3.5 w-3.5 shrink-0" />
                      <span className="relative z-10 truncate">{item.label}</span>
                    </Link>
                  </motion.div>
                );
              })}
            </nav>
          </main>
        </div>
      </div>

      {/* Slide-in Navigation & Active Trips Drawer (Mobile + Desktop Rail Trips button) */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            key="nav-drawer-backdrop"
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex bg-black/45 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          >
            <motion.div
              key="nav-drawer-panel"
              initial={prefersReduced ? { x: 0 } : { x: '-100%' }}
              animate={{ x: 0 }}
              exit={prefersReduced ? { x: 0 } : { x: '-100%' }}
              transition={
                prefersReduced
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 360, damping: 34 }
              }
              className="w-72 max-w-[85vw] h-full shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {renderDrawerContent()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
