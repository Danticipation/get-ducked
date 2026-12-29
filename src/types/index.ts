export interface QrPosition {
  x: number;
  y: number;
}

export interface QrStyle {
  duckId: string;
  paletteId: string;
  accessoryId: string;
  qrPosition?: QrPosition;
  qrSize?: number;
  duckSize?: number;
}

export interface UserProfile {
  uid: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  jeepNickname?: string;
  jeepColor?: string;
  jeepYear?: string;
  jeepModel?: string;
  mods?: string;
  instagramHandle?: string;
  rigPhotoUrl?: string;
  totalDucksGiven: number;
  totalDucksReceived: number;
  totalPoints: number;
  currentStreak: number;
  bestStreak: number;
  rankTitle: string;
  badges?: string[];
  onboarded?: boolean;
  pushToken?: string;
  isAdmin?: boolean;
  isVerified?: boolean;
  isPremium?: boolean;
  isApprovedPoster?: boolean;
  unlockedDucks?: string[];
  qrStyle?: QrStyle;
}

export interface UserPrivateData {
  pushToken?: string;
  isAdmin?: boolean;
}

export interface MessageRecipient {
  uid: string;
  username: string;
  displayName: string;
}

export interface DuckEvent {
  id: string;
  fromUid: string;
  toUid: string;
  timestamp: { toDate: () => Date };
  pointsAwarded: number;
  isRevenge?: boolean;
  isDriveThruBonus?: boolean;
  chainLength?: number;
  location?: { latitude: number; longitude: number };
  duckType?: string;
}

export interface LeaderboardEntry {
  userId: string;
  username: string;
  displayName?: string;
  score: number;
  rank: number;
  rankTitle?: string;
}

export interface WeeklyLeaderboardDoc {
  weekStart: string;
  userId: string;
  score: number;
  rank: number;
}

export interface ForumSubject {
  id: string;
  title: string;
  description?: string;
  createdBy: string;
  createdAt: number;
}

export interface ForumThread {
  id: string;
  subjectId: string;
  title: string;
  createdBy: string;
  createdAt: number;
}

export interface ForumPost {
  id: string;
  threadId: string;
  authorUid: string;
  body: string;
  createdAt: number;
  isHidden: boolean;
}

export type ForumTargetType = 'post' | 'thread';

export interface ForumFlag {
  id: string;
  targetType: ForumTargetType;
  targetId: string;
  flaggedBy: string;
  reason?: string;
  status: 'open' | 'resolved';
  resolvedBy?: string;
  resolvedAt?: number;
}

export interface DirectMessageThread {
  id: string;
  participantA: string;
  participantB: string;
}

export interface DirectMessage {
  id: string;
  threadId: string;
  fromUid: string;
  toUid: string;
  body: string;
  createdAt: number;
}

export type CalendarEventType = 'trail_ride' | 'meet_up' | 'charity' | 'bbq' | 'other';

export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  eventType: CalendarEventType;
  location?: string;
  startsAt: number;
  endsAt?: number;
  createdBy: string;
  createdByName?: string;
  createdAt: number;
}
