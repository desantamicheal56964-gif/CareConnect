import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  type AuthActionResult,
  type AuthSubmissionPayload,
  type SupabaseSignInRecord,
  type SupabaseUserProfile,
  fetchCurrentUserProfile,
  fetchRecentSignInRecords,
  isSupabaseConfigured,
  signInWithSupabase,
  signUpWithSupabase,
  supabase,
} from '../lib/supabase';
import { useApp } from './AppContext';

interface AuthContextValue {
  user: User | null;
  profile: SupabaseUserProfile | null;
  signInRecords: SupabaseSignInRecord[];
  loading: boolean;
  missingTables: boolean;
  authModalOpen: boolean;
  authModalMode: 'sign_in' | 'sign_up';
  openAuthModal: (mode?: 'sign_in' | 'sign_up') => void;
  closeAuthModal: () => void;
  submitSignIn: (payload: AuthSubmissionPayload) => Promise<AuthActionResult>;
  submitSignUp: (payload: AuthSubmissionPayload) => Promise<AuthActionResult>;
  signOut: () => Promise<void>;
  refreshAccountData: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { pushToast } = useApp();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<SupabaseUserProfile | null>(null);
  const [signInRecords, setSignInRecords] = useState<SupabaseSignInRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [missingTables, setMissingTables] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'sign_in' | 'sign_up'>('sign_in');

  const loadUserRecords = useCallback(async (uid: string) => {
    const [{ profile: prof, missingTables: missing }, records] = await Promise.all([
      fetchCurrentUserProfile(uid),
      fetchRecentSignInRecords(uid),
    ]);
    setProfile(prof);
    setMissingTables(missing);
    setSignInRecords(records);
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const sessionUser = data.session?.user ?? null;
      setUser(sessionUser);
      setLoading(false);
      if (sessionUser) {
        void loadUserRecords(sessionUser.id);
      }
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const sessionUser = session?.user ?? null;
      setUser(sessionUser);
      if (sessionUser) {
        void loadUserRecords(sessionUser.id);
      } else {
        setProfile(null);
        setSignInRecords([]);
      }
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, [loadUserRecords]);

  const openAuthModal = useCallback((mode: 'sign_in' | 'sign_up' = 'sign_in') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const refreshAccountData = useCallback(async () => {
    if (user) {
      await loadUserRecords(user.id);
    }
  }, [loadUserRecords, user]);

  const submitSignIn = useCallback(
    async (payload: AuthSubmissionPayload): Promise<AuthActionResult> => {
      const res = await signInWithSupabase(payload);
      if (res.ok && res.user) {
        setUser(res.user);
        setMissingTables(Boolean(res.missingTables));
        await loadUserRecords(res.user.id);
        pushToast({
          title: 'Signed In',
          description: res.message || `Welcome back, ${payload.fullName || res.user.email}.`,
          tone: res.missingTables ? 'warning' : 'care',
        });
      }
      return res;
    },
    [loadUserRecords, pushToast]
  );

  const submitSignUp = useCallback(
    async (payload: AuthSubmissionPayload): Promise<AuthActionResult> => {
      const res = await signUpWithSupabase(payload);
      if (res.ok && res.user) {
        setMissingTables(Boolean(res.missingTables));
        if (!res.needsEmailVerification) {
          setUser(res.user);
          await loadUserRecords(res.user.id);
        }
        pushToast({
          title: res.needsEmailVerification ? 'Check Your Email' : 'Account Created',
          description: res.message,
          tone: res.needsEmailVerification || res.missingTables ? 'info' : 'care',
        });
      }
      return res;
    },
    [loadUserRecords, pushToast]
  );

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setSignInRecords([]);
    pushToast({ title: 'Signed Out', description: 'You have safely signed out.', tone: 'info' });
  }, [pushToast]);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        signInRecords,
        loading,
        missingTables,
        authModalOpen,
        authModalMode,
        openAuthModal,
        closeAuthModal,
        submitSignIn,
        submitSignUp,
        signOut,
        refreshAccountData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
