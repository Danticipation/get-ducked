import {
  addDoc,
  collection,
  getDocs,
  orderBy,
  query,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { getUserProfile } from './userService';
import type { CalendarEvent, CalendarEventType, UserProfile } from '../types';

const CALENDAR_EVENTS = 'calendarEvents';

export function canPostCalendarEvent(profile: UserProfile | null | undefined): boolean {
  if (!profile) return false;
  return Boolean(profile.isAdmin || profile.isVerified || profile.isPremium || profile.isApprovedPoster);
}

function requireNonEmpty(value: string, name: string): void {
  if (!value || value.trim().length === 0) {
    throw new Error(`${name} is required`);
  }
}

export async function listCalendarEvents(): Promise<CalendarEvent[]> {
  const q = query(collection(db, CALENDAR_EVENTS), orderBy('startsAt', 'asc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CalendarEvent, 'id'>) }));
}

export interface CreateCalendarEventInput {
  title: string;
  description?: string;
  eventType: CalendarEventType;
  location?: string;
  startsAt: number;
  endsAt?: number;
}

export async function createCalendarEvent(
  uid: string,
  input: CreateCalendarEventInput
): Promise<CalendarEvent> {
  const profile = await getUserProfile(uid);
  if (!canPostCalendarEvent(profile)) {
    throw new Error('Only verified, premium, or approved users can post events.');
  }

  requireNonEmpty(input.title, 'Title');
  if (!input.startsAt || Number.isNaN(input.startsAt)) {
    throw new Error('Start time is required');
  }
  if (input.endsAt && input.endsAt < input.startsAt) {
    throw new Error('End time must be after start time');
  }

  const now = Date.now();
  const payload = {
    title: input.title.trim(),
    description: input.description?.trim() || null,
    eventType: input.eventType,
    location: input.location?.trim() || null,
    startsAt: input.startsAt,
    endsAt: input.endsAt ?? null,
    createdBy: uid,
    createdByName: profile?.displayName || profile?.username || 'Duck U member',
    createdAt: now,
  };

  const ref = await addDoc(collection(db, CALENDAR_EVENTS), payload);
  return {
    id: ref.id,
    title: payload.title,
    description: payload.description ?? undefined,
    eventType: payload.eventType,
    location: payload.location ?? undefined,
    startsAt: payload.startsAt,
    endsAt: payload.endsAt ?? undefined,
    createdBy: payload.createdBy,
    createdByName: payload.createdByName,
    createdAt: payload.createdAt,
  };
}
