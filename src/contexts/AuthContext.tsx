import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, onSnapshot, Unsubscribe } from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { getUserProfile, createUserProfile, toPublicUserProfile } from '../services/userService';
import type { UserProfile } from '../types';

interface AuthState {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const profileUnsubRef = useRef<Unsubscribe | null>(null);

  const refreshProfile = async () => {
    return;
  };

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      if (profileUnsubRef.current) {
        profileUnsubRef.current();
        profileUnsubRef.current = null;
      }

      if (!fbUser) {
        setUser(null);
        setProfile(null);
        setLoading(false);
        return;
      }

      // Don't setUser yet — wait until the first snapshot arrives
      // so user + profile arrive in the same render cycle.
      // This prevents the Onboarding screen from flashing.

      try {
        const existing = await getUserProfile(fbUser.uid);
        if (!existing) {
          await createUserProfile(fbUser.uid, {
            displayName: fbUser.displayName ?? undefined,
            avatarUrl: fbUser.photoURL ?? undefined,
          });
        }
      } catch (e) {
        console.error('Profile bootstrap failed:', e);
      }

      const ref = doc(db, 'users', fbUser.uid);
      profileUnsubRef.current = onSnapshot(
        ref,
        (snap) => {
          if (snap.exists()) {
            setProfile(toPublicUserProfile(snap.id, snap.data() as Record<string, unknown>));
          } else {
            setProfile(null);
          }
          setUser(fbUser);
          setLoading(false);
        },
        (err) => {
          console.error('profile snapshot error:', err);
          setUser(fbUser);
          setLoading(false);
        }
      );
    });

    return () => {
      if (profileUnsubRef.current) {
        profileUnsubRef.current();
        profileUnsubRef.current = null;
      }
      unsubAuth();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, profile, loading, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
