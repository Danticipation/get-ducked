import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { getUserPrivate, getUserProfile } from './userService';
import type { ForumFlag, ForumPost, ForumSubject, ForumTargetType, ForumThread } from '../types';

const FORUM_SUBJECTS = 'forumSubjects';
const FORUM_THREADS = 'forumThreads';
const FORUM_POSTS = 'forumPosts';
const FORUM_FLAGS = 'forumFlags';

function requireNonEmpty(value: string, name: string): void {
  if (!value || value.trim().length === 0) {
    throw new Error(`${name} must not be empty`);
  }
}

function toDoc<T>(id: string, data: unknown): T {
  return { id, ...(data as T) };
}

export async function listForumSubjects(): Promise<ForumSubject[]> {
  const q = query(collection(db, FORUM_SUBJECTS), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => toDoc<ForumSubject>(d.id, d.data()));
}

export async function listForumThreads(subjectId: string): Promise<ForumThread[]> {
  const q = query(
    collection(db, FORUM_THREADS),
    where('subjectId', '==', subjectId),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  const threads = snap.docs.map((d) => toDoc<ForumThread>(d.id, d.data()));
  const visible: ForumThread[] = [];
  for (const thread of threads) {
    const posts = await listForumPosts(thread.id);
    if (posts.length > 0) visible.push(thread);
  }
  return visible;
}

export async function listForumPosts(threadId: string): Promise<ForumPost[]> {
  const q = query(
    collection(db, FORUM_POSTS),
    where('threadId', '==', threadId),
    where('isHidden', '==', false),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => toDoc<ForumPost>(d.id, d.data()));
}

export async function countVisibleForumThreadsBySubject(): Promise<Record<string, number>> {
  const [threadSnap, postSnap] = await Promise.all([
    getDocs(query(collection(db, FORUM_THREADS), orderBy('createdAt', 'desc'))),
    getDocs(query(collection(db, FORUM_POSTS), where('isHidden', '==', false))),
  ]);
  const visibleThreadIds = new Set<string>();
  for (const d of postSnap.docs) {
    const threadId = (d.data() as ForumPost).threadId;
    if (threadId) visibleThreadIds.add(threadId);
  }
  const counts: Record<string, number> = {};
  for (const d of threadSnap.docs) {
    if (!visibleThreadIds.has(d.id)) continue;
    const subjectId = (d.data() as ForumThread).subjectId;
    if (!subjectId) continue;
    counts[subjectId] = (counts[subjectId] ?? 0) + 1;
  }
  return counts;
}

export async function createForumSubject(
  uid: string,
  title: string,
  description?: string
): Promise<ForumSubject> {
  requireNonEmpty(title, 'Subject title');
  const now = Date.now();
  const ref = await addDoc(collection(db, FORUM_SUBJECTS), {
    title,
    description: description ?? null,
    createdBy: uid,
    createdAt: now,
  });
  return { id: ref.id, title, description: description ?? undefined, createdBy: uid, createdAt: now };
}

export async function createForumThread(
  uid: string,
  subjectId: string,
  title: string,
  initialBody: string
): Promise<ForumThread> {
  requireNonEmpty(title, 'Thread title');
  requireNonEmpty(initialBody, 'Initial post body');
  const subjectSnap = await getDoc(doc(db, FORUM_SUBJECTS, subjectId));
  if (!subjectSnap.exists()) {
    throw new Error('Subject not found');
  }
  const now = Date.now();
  const threadRef = await addDoc(collection(db, FORUM_THREADS), {
    subjectId,
    title,
    createdBy: uid,
    createdAt: now,
  });
  await addDoc(collection(db, FORUM_POSTS), {
    threadId: threadRef.id,
    authorUid: uid,
    body: initialBody,
    createdAt: now,
    isHidden: false,
  });
  return { id: threadRef.id, subjectId, title, createdBy: uid, createdAt: now };
}

export async function addForumPost(uid: string, threadId: string, body: string): Promise<ForumPost> {
  requireNonEmpty(body, 'Post body');
  const now = Date.now();
  const ref = await addDoc(collection(db, FORUM_POSTS), {
    threadId,
    authorUid: uid,
    body,
    createdAt: now,
    isHidden: false,
  });
  return { id: ref.id, threadId, authorUid: uid, body, createdAt: now, isHidden: false };
}

export async function flagForumContent(
  uid: string,
  targetType: ForumTargetType,
  targetId: string,
  reason?: string
): Promise<ForumFlag> {
  if (targetType !== 'post' && targetType !== 'thread') {
    throw new Error('Invalid targetType');
  }
  if (targetType === 'post') {
    const postSnap = await getDoc(doc(db, FORUM_POSTS, targetId));
    if (!postSnap.exists()) {
      throw new Error('Post not found');
    }
    const data = postSnap.data() as ForumPost;
    if (data.authorUid === uid) {
      throw new Error('You cannot flag your own post');
    }
  } else {
    const threadSnap = await getDoc(doc(db, FORUM_THREADS, targetId));
    if (!threadSnap.exists()) {
      throw new Error('Thread not found');
    }
    const data = threadSnap.data() as ForumThread;
    if (data.createdBy === uid) {
      throw new Error('You cannot flag your own thread');
    }
  }
  const ref = await addDoc(collection(db, FORUM_FLAGS), {
    targetType,
    targetId,
    flaggedBy: uid,
    reason: reason ?? null,
    status: 'open',
  });
  return {
    id: ref.id,
    targetType,
    targetId,
    flaggedBy: uid,
    reason: reason ?? undefined,
    status: 'open',
  };
}

export async function listOpenFlags(): Promise<ForumFlag[]> {
  const q = query(collection(db, FORUM_FLAGS), where('status', '==', 'open'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => toDoc<ForumFlag>(d.id, d.data()));
}

export async function resolveFlag(uid: string, flagId: string): Promise<ForumFlag> {
  const [profile, privateData] = await Promise.all([getUserProfile(uid), getUserPrivate(uid)]);
  if (!privateData?.isAdmin && !profile?.isAdmin) {
    throw new Error('Only admins can resolve flags');
  }
  const flagRef = doc(db, FORUM_FLAGS, flagId);
  const snap = await getDoc(flagRef);
  if (!snap.exists()) {
    throw new Error('Flag not found');
  }
  const data = snap.data() as ForumFlag;
  const now = Date.now();
  await updateDoc(flagRef, {
    status: 'resolved',
    resolvedBy: uid,
    resolvedAt: now,
  });
  return { ...data, id: flagId, status: 'resolved', resolvedBy: uid, resolvedAt: now };
}

export async function getForumSubject(id: string): Promise<ForumSubject | null> {
  const snap = await getDoc(doc(db, FORUM_SUBJECTS, id));
  if (!snap.exists()) return null;
  return toDoc<ForumSubject>(snap.id, snap.data());
}

export async function getForumThread(id: string): Promise<ForumThread | null> {
  const snap = await getDoc(doc(db, FORUM_THREADS, id));
  if (!snap.exists()) return null;
  return toDoc<ForumThread>(snap.id, snap.data());
}
