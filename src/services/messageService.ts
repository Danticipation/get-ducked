import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import type { DirectMessage, DirectMessageThread } from '../types';

const DIRECT_MESSAGE_THREADS = 'directMessageThreads';
const DIRECT_MESSAGES = 'directMessages';

function requireNonEmpty(value: string, name: string): void {
  if (!value || value.trim().length === 0) {
    throw new Error(`${name} must not be empty`);
  }
}

function toDoc<T>(id: string, data: unknown): T {
  return { id, ...(data as T) };
}

export async function listDirectMessageThreads(uid: string): Promise<DirectMessageThread[]> {
  const snap = await getDocs(collection(db, DIRECT_MESSAGE_THREADS));
  return snap.docs
    .map((d) => toDoc<DirectMessageThread>(d.id, d.data()))
    .filter((t) => t.participantA === uid || t.participantB === uid);
}

export async function listDirectMessageMessages(threadId: string): Promise<DirectMessage[]> {
  const q = query(
    collection(db, DIRECT_MESSAGES),
    where('threadId', '==', threadId),
    orderBy('createdAt', 'asc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => toDoc<DirectMessage>(d.id, d.data()));
}

export async function sendDirectMessage(
  uid: string,
  toUid: string,
  body: string
): Promise<DirectMessage> {
  requireNonEmpty(body, 'Message body');
  if (uid === toUid) {
    throw new Error('Cannot message yourself');
  }
  const [participantA, participantB] = [uid, toUid].sort();
  const threadId = `${participantA}_${participantB}`;
  const threadRef = doc(db, DIRECT_MESSAGE_THREADS, threadId);
  const threadSnap = await getDoc(threadRef);
  if (!threadSnap.exists()) {
    await setDoc(threadRef, { participantA, participantB });
  }
  const now = Date.now();
  const ref = await addDoc(collection(db, DIRECT_MESSAGES), {
    threadId,
    fromUid: uid,
    toUid,
    body,
    createdAt: now,
  });
  return { id: ref.id, threadId, fromUid: uid, toUid, body, createdAt: now };
}
