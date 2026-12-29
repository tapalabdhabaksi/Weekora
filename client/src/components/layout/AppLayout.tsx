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
      return <UserPlus className="h-4 w-4 text-sky-600" />;
    case 'vote':
      return <Vote className="h-4 w-4 text-amber-600" />;
    case 'expense':
    case 'budget':
      return <Wallet className="h-4 w-4 text-emerald-600" />;
    case 'itinerary':
      return <Sparkles className="h-4 w-4 text-[#0F5C5C]" />;
    default:
      return <MapPin className="h-4 w-4 text-[#0F5C5C]" />;
  }
}

export const AppLayout: React.FC<AppLayoutProps> = ({ children, title }) => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [quickTrips, setQuickTrips] = useState<Trip[]>([]);
  const popoverRef = useRef<HTMLDivElement>(null);

  const loadSidebarAndNotifs = useCallback(async () => {
    const [notifs, trips] = await Promise.all([
      dataService.getNotifications(user.id),
      dataService.getUserTrips(user.id),
    ]);
    setNotifications(notifs);
    setQuickTrips(trips.slice(0, 5));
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
    { label: 'Profile & Preferences', to: '/account', icon: Settings },
    { label: 'Product Tour', to: '/', icon: Compass },
  ];

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-[#F7F4EC] border-r border-[#E6E1D6]">
      <div className="flex items-center justify-between px-5 h-16 border-b border-[#E6E1D6]">
        <Link
          to="/dashboard"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 group"
        >
          <div className="flex h-8.5 w-8.5 items-center justify-center rounded-[10px] bg-[#0F3D3E] text-[#FAF8F4] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] group-hover:bg-[#0B2E2F] transition-colors">
            <Compass className="h-4.5 w-4.5" />
          </div>
          <div>
            <span className="block text-[15px] font-semibold tracking-[-0.02em] text-[#18181B] font-display leading-none">
              Weekora
            </span>
            <span className="mt-0.5 block text-[11px] font-medium text-[#71717A]">
              Weekend Planner
            </span>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-[#71717A] hover:bg-[#EDE8DD] hover:text-[#18181B] cursor-pointer"
          aria-label="Close menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-5 space-y-7">
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`relative flex items-center gap-3 rounded-[10px] px-3 py-2 text-[13.5px] transition-colors ${
                  active
                    ? 'bg-[#EDE8DD] text-[#0F3D3E] font-semibold before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[2.5px] before:rounded-r-full before:bg-[#0F3D3E]'
                    : 'text-[#52525B] font-medium hover:bg-[#EFEBE2]/80 hover:text-[#18181B]'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#0F3D3E]' : 'text-[#71717A]'}`} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div>
          <div className="px-3 mb-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.07em] text-[#71717A]">
              Active Trips
            </span>
            <span className="text-[11px] font-medium tabular-nums text-[#71717A]">{quickTrips.length}</span>
          </div>
          {quickTrips.length === 0 ? (
            <p className="px-3 text-xs text-[#71717A]">No trips yet.</p>
          ) : (
            <div className="space-y-0.5">
              {quickTrips.map((trip) => {
                const active = location.pathname === `/trips/${trip.id}`;
                return (
                  <Link
                    key={trip.id}
                    to={`/trips/${trip.id}`}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13px] transition-colors ${
                      active
                        ? 'bg-[#EDE8DD] text-[#0F3D3E] font-semibold'
                        : 'text-[#52525B] hover:bg-[#EFEBE2]/80 hover:text-[#18181B]'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                        active ? 'bg-[#0F3D3E]' : 'bg-[#C7BEB0]'
                      }`}
                    />
                    <span className="truncate">{trip.title}</span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="p-3 border-t border-[#E6E1D6] bg-[#F3EFE7]/70">
        <Link
          to="/account"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-3 rounded-[10px] p-2 hover:bg-white/80 transition-colors"
        >
          <div className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-full bg-[#0F3D3E] text-[11px] font-semibold text-[#FAF8F4]">
            {getInitials(user.fullName)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-[#18181B]">{user.fullName}</p>
            <p className="truncate text-[11.5px] text-[#71717A]">{user.email}</p>
          </div>
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF8F4] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer with AnimatePresence */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="mobile-drawer-backdrop"
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 lg:hidden flex bg-slate-900/40 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          >
            <motion.div
              key="mobile-drawer-panel"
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
              {renderSidebarContent()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-[#FAF8F4]/90 backdrop-blur-md border-b border-[#E6E1D6] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden rounded-lg p-2 text-[#52525B] hover:bg-[#EDE8DD] cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            {title && (
              <h1 className="text-[17px] font-semibold tracking-[-0.02em] text-[#18181B] font-display truncate">
                {title}
              </h1>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Notifications Bell Popover */}
            <div className="relative" ref={popoverRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  void loadSidebarAndNotifs();
                }}
                aria-label="Notifications"
                className="relative rounded-[10px] border border-transparent p-2 text-[#52525B] hover:border-[#E6E1D6] hover:bg-white hover:text-[#18181B] cursor-pointer transition-colors active:scale-95"
              >
                <Bell className="h-4.5 w-4.5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#B45309] px-1 text-[10px] font-semibold text-[#FAF8F4] tabular-nums">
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
                    className="origin-top-right absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-[#E7E5E0] bg-white shadow-xl overflow-hidden z-50"
                  >
                    <div className="flex items-center justify-between px-4 py-3 border-b border-[#E7E5E0] bg-[#FAFAF8]">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">Notifications</span>
                        {unreadCount > 0 && (
                          <Badge variant="accent">{unreadCount} new</Badge>
                        )}
                      </div>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#0F5C5C] hover:underline cursor-pointer"
                        >
                          <CheckCheck className="h-3.5 w-3.5" />
                          Mark all read
                        </button>
                      )}
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-[#F1EFEA]">
                      {notifications.length === 0 ? (
                        <div className="px-4 py-8 text-center text-sm text-slate-500">
                          You’re all caught up!
                        </div>
                      ) : (
                        notifications.map((notif) => (
                          <button
                            key={notif.id}
                            type="button"
                            onClick={() => void handleMarkRead(notif)}
                            className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-[#FAFAF8] cursor-pointer ${
                              notif.read ? 'opacity-70' : 'bg-teal-50/30'
                            }`}
                          >
                            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F4F2EC]">
                              <NotificationIcon type={notif.type} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-xs font-semibold text-slate-900 truncate">
                                  {notif.title}
                                </p>
                                <span className="text-[10px] text-slate-400 shrink-0">
                                  {formatRelativeTime(notif.createdAt)}
                                </span>
                              </div>
                              <p className="mt-0.5 text-xs text-slate-600 line-clamp-2">
                                {notif.message}
                              </p>
                            </div>
                            {!notif.read && (
                              <span
                                title="Unread"
                                className="mt-1.5 h-2 w-2 rounded-full bg-[#0F5C5C] shrink-0 animate-pulse-soft"
                              />
                            )}
                            {notif.read && (
                              <Check className="mt-1 h-3.5 w-3.5 text-slate-300 shrink-0" />
                            )}
                          </button>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Traveler Profile Avatar Quick Link */}
            <Link
              to="/account"
              className="flex items-center gap-2 rounded-[10px] border border-[#E6E1D6] bg-white pl-1.5 pr-3 py-1 hover:border-[#CFC7B8] transition-colors"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0F3D3E] text-[11px] font-semibold text-[#FAF8F4]">
                {getInitials(user.fullName)}
              </div>
              <span className="hidden md:inline text-[12.5px] font-medium text-[#27272A] max-w-[120px] truncate">
                {user.fullName}
              </span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
