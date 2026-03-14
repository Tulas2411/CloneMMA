import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { buildProfileFromMetadata, fetchProfile, type Profile } from '@/lib/profile';

type AuthContextType = {
  session: Session | null;
  isLoading: boolean;
  profile: Profile | null;
  isProfileLoading: boolean;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
  session: null,
  isLoading: true,
  profile: null,
  isProfileLoading: true,
  refreshProfile: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isProfileLoading, setIsProfileLoading] = useState(true);
  const profileFetchedRef = useRef(false);

  // ── Session listener ──────────────────────────────────────────────
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setIsLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // ── Profile loader ────────────────────────────────────────────────
  const userId = session?.user?.id;

  const refreshProfile = useCallback(async () => {
    if (!userId) {
      setProfile(null);
      setIsProfileLoading(false);
      return;
    }

    setIsProfileLoading(true);

    try {
      const loadedProfile = await fetchProfile(userId);

      if (loadedProfile) {
        setProfile(loadedProfile);
      } else {
        const {
          data: { session: currentSession },
        } = await supabase.auth.getSession();
        setProfile(buildProfileFromMetadata(userId, currentSession?.user?.user_metadata ?? {}));
      }
    } catch {
      const {
        data: { session: currentSession },
      } = await supabase.auth.getSession();
      setProfile(buildProfileFromMetadata(userId, currentSession?.user?.user_metadata ?? {}));
    } finally {
      setIsProfileLoading(false);
    }
  }, [userId]);

  // Load profile once when userId changes (login / logout).
  // The ref prevents double-fetching on mount caused by React strict mode
  // or rapid auth state events.
  useEffect(() => {
    if (!userId) {
      profileFetchedRef.current = false;
      setProfile(null);
      setIsProfileLoading(false);
      return;
    }

    if (profileFetchedRef.current) {
      return;
    }

    profileFetchedRef.current = true;
    void refreshProfile();
  }, [userId, refreshProfile]);

  return (
    <AuthContext.Provider value={{ session, isLoading, profile, isProfileLoading, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
