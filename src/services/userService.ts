import {
  doc,
  getDoc,
  setDoc,
  getDocs,
  collection,
  query,
  orderBy,
  limit,
  where,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, cloudFunctions } from '../config/firebase';
import type { MessageRecipient, UserPrivateData, UserProfile, WeeklyLeaderboardDoc } from '../types';
import { DEFAULT_DUCKS } from '../constants/ducks';

const USERS = 'users';
const USER_PRIVATE_DOC = 'data';
const DEFAULT_USERNAME = 'JeepQuack42';

/** Drop server-only fields that must not live on publicly readable user docs. */
export function toPublicUserProfile(uid: string, data: Record<string, unknown>): UserProfile {
  const { pushToken: _pushToken, isAdmin: _isAdmin, ...publicFields } = data;
  return { uid, ...publicFields } as UserProfile;
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const ref = doc(db, USERS, uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return toPublicUserProfile(snap.id, snap.data() as Record<string, unknown>);
}

export async function listMessageRecipients(): Promise<MessageRecipient[]> {
  const callable = httpsCallable<Record<string, never>, MessageRecipient[]>(
    cloudFunctions,
    'listMessageRecipients'
  );
  const result = await callable({});
  return Array.isArray(result.data) ? result.data : [];
}

export async function getUserPrivate(uid: string): Promise<UserPrivateData | null> {
  const snap = await getDoc(doc(db, USERS, uid, 'private', USER_PRIVATE_DOC));
  if (!snap.exists()) return null;
  return snap.data() as UserPrivateData;
}

export async function setUserPushToken(uid: string, pushToken: string): Promise<void> {
  await setDoc(doc(db, USERS, uid, 'private', USER_PRIVATE_DOC), { pushToken }, { merge: true });
}

export async function createUserProfile(
  uid: string,
  data: Partial<UserProfile>
): Promise<UserProfile> {
  const badges: string[] = [];

  const profile: Omit<UserProfile, 'uid'> & { uid: string } = {
    uid,
    username: data.username ?? DEFAULT_USERNAME,
    displayName: data.displayName ?? data.username ?? DEFAULT_USERNAME,
    avatarUrl: data.avatarUrl,
    jeepNickname: data.jeepNickname,
    jeepColor: data.jeepColor,
    totalDucksGiven: 0,
    totalDucksReceived: 0,
    totalPoints: 0,
    currentStreak: 0,
    bestStreak: 0,
    rankTitle: 'Sitting Duck',
    badges,
    onboarded: data.onboarded ?? false,
    unlockedDucks: [...DEFAULT_DUCKS],
    ...Object.fromEntries(Object.entries(data).filter(([_, v]) => v !== undefined)),
  };

  const ref = doc(db, USERS, uid);
    // Remove any undefined values — Firestore rejects them.
    Object.keys(profile).forEach((k) => {
      if ((profile as any)[k] === undefined) delete (profile as any)[k];
    });
    delete (profile as any).pushToken;
    delete (profile as any).isAdmin;
  await setDoc(ref, profile);
  return toPublicUserProfile(uid, profile as Record<string, unknown>);
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<Pick<UserProfile, 'username' | 'displayName' | 'avatarUrl' | 'jeepNickname' | 'jeepColor' | 'jeepYear' | 'jeepModel' | 'mods' | 'instagramHandle' | 'rigPhotoUrl' | 'onboarded' | 'qrStyle'>>
): Promise<void> {
  const ref = doc(db, USERS, uid);
  await setDoc(ref, updates as Record<string, unknown>, { merge: true });
}

export async function getAllTimeLeaderboard(limitCount: number = 50): Promise<UserProfile[]> {
  const q = query(
    collection(db, USERS),
    orderBy('totalPoints', 'desc'),
    limit(limitCount)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => toPublicUserProfile(d.id, d.data() as Record<string, unknown>));
}

function getWeekStart(date: Date): string {
  const d = new Date(date);
  const day = d.getUTCDay();
  const diff = d.getUTCDate() - day + (day === 0 ? -6 : 1);
  d.setUTCDate(diff);
  return d.toISOString().slice(0, 10);
}

export async function getWeeklyLeaderboard(limitCount: number = 50): Promise<(WeeklyLeaderboardDoc & { username?: string; displayName?: string })[]> {
  const weekStart = getWeekStart(new Date());
  const q = query(
    collection(db, 'leaderboards'),
    where('weekStart', '==', weekStart),
    orderBy('score', 'desc'),
    limit(limitCount)
  );
  const snap = await getDocs(q);
  const entries = snap.docs.map((d) => ({ ...d.data(), userId: d.data().userId })) as (WeeklyLeaderboardDoc & { username?: string; displayName?: string })[];
  for (const e of entries) {
    const profile = await getUserProfile(e.userId);
    if (profile) {
      e.username = profile.username;
      e.displayName = profile.displayName;
    }
  }
  return entries;
}
