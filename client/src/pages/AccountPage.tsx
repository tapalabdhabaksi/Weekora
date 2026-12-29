import React, { useEffect, useState } from 'react';
import { Mail, Phone, RotateCcw, User } from 'lucide-react';
import { AppLayout } from '../components/layout/AppLayout';
import { Button, Card, Input, Modal } from '../components/ui';
import { PageTransition } from '../components/ui/motion';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const AccountPage: React.FC = () => {
  const { user, updateProfile, resetDemoData } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone ?? '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    setFullName(user.fullName);
    setEmail(user.email);
    setPhone(user.phone ?? '');
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      showToast('Full name must be at least 2 characters.', 'error');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      showToast('Please enter a valid email address.', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      await updateProfile({ fullName, email, phone });
      showToast('Traveler profile updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      await resetDemoData();
      showToast('Sample trips restored to default Darjeeling, Gangtok & Shillong plans.', 'success');
      setResetOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to reset sample data.', 'error');
    } finally {
      setResetting(false);
    }
  };

  return (
    <AppLayout title="Profile & Preferences">
      <PageTransition className="max-w-3xl space-y-6">
        {/* Traveler Profile Editor */}
        <Card padding="lg">
          <div className="pb-4 border-b border-[var(--gw-border)]">
            <h2 className="text-lg font-semibold text-slate-900 font-display">
              Traveler Profile
            </h2>
            <p className="text-xs text-slate-500">
              Your name and contact details are used as the Group Administrator on trips you create.
            </p>
          </div>

          <form onSubmit={handleSaveProfile} className="mt-5 space-y-4 max-w-lg">
            <Input
              label="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              leftIcon={<User className="h-4 w-4" />}
              required
            />
            <Input
              label="Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail className="h-4 w-4" />}
              required
            />
            <Input
              label="Phone Number (Optional)"
              placeholder="+91 98450 12345"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              leftIcon={<Phone className="h-4 w-4" />}
            />
            <div className="pt-1">
              <Button type="submit" loading={savingProfile}>
                Save Profile
              </Button>
            </div>
          </form>
        </Card>

        {/* Reset Sample Trip Data */}
        <Card
          padding="lg"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div>
            <h2 className="text-base font-semibold text-slate-900 font-display">
              Reset Sample Trip Data
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Restore the pre-seeded Darjeeling Weekend Trip, Gangtok &amp; Changu Lake Escape,
              and Shillong Waterfall Weekend plans to their original state in local storage.
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => setResetOpen(true)}
            leftIcon={<RotateCcw className="h-4 w-4" />}
          >
            Reset Sample Data
          </Button>
        </Card>
      </PageTransition>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset Sample Trip Data?"
        description="All local changes, custom trips, and expenses saved in this browser will be replaced with the fresh starter trips."
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setResetOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" loading={resetting} onClick={handleResetDemo}>
              Reset Data
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Your browser workspace will be restored with the default Darjeeling, Gangtok, and
          Shillong weekend trips.
        </p>
      </Modal>
    </AppLayout>
  );
};
