import React, { createContext, useCallback, useContext, useState } from 'react';
import * as dataService from '../services/dataService';
import type { UserProfile } from '../types';

interface AuthContextValue {
  user: UserProfile;
  loading: boolean;
  updateProfile: (
    updates: Partial<Pick<UserProfile, 'fullName' | 'email' | 'phone' | 'avatarUrl'>>
  ) => Promise<UserProfile>;
  resetDemoData: () => Promise<UserProfile>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile>(() => dataService.getCurrentUserSync());

  const updateProfile = useCallback(
    async (updates: Partial<Pick<UserProfile, 'fullName' | 'email' | 'phone' | 'avatarUrl'>>) => {
      const updated = await dataService.updateProfile(user.id, updates);
      setUser(updated);
      return updated;
    },
    [user.id]
  );

  const resetDemoData = useCallback(async () => {
    const fresh = await dataService.resetDemoData();
    setUser(fresh);
    return fresh;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading: false,
        updateProfile,
        resetDemoData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
