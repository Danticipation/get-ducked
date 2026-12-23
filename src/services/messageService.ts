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

export function canonicalDirectMessageThreadId(uidA: string, uidB: string): string {
  const [participantA, participantB] = [uidA, uidB].sort();
  return `${participantA}_${participantB}`;
}

function assertThreadMatchesParticipants(
  thread: DirectMessageThread,
  uid: string,
  toUid: string
): void {
  const expectedId = canonicalDirectMessageThreadId(uid, toUid);
  if (thread.id !== expectedId) {
    throw new Error('Invalid conversation');
  }
  const participants = new Set([thread.participantA, thread.participantB]);
  if (!participants.has(uid) || !participants.has(toUid)) {
    throw new Error('Invalid conversation');
  }
}

function requireNonEmpty(value: string, name: string): void {
  if (!value || value.trim().length === 0) {
    throw new Error(`${name} must not be empty`);
  }
}

function toDoc<T>(id: string, data: unknown): T {
  return { id, ...(data as T) };
}

export async function listDirectMessageThreads(uid: string): Promise<DirectMessageThread[]> {
  const [asA, asB] = await Promise.all([
    getDocs(query(collection(db, DIRECT_MESSAGE_THREADS), where('participantA', '==', uid))),
    getDocs(query(collection(db, DIRECT_MESSAGE_THREADS), where('participantB', '==', uid))),
  ]);
  const byId = new Map<string, DirectMessageThread>();
  for (const d of [...asA.docs, ...asB.docs]) {
    byId.set(d.id, toDoc<DirectMessageThread>(d.id, d.data()));
  }
  return Array.from(byId.values());
}

export async function listDirectMessageMessages(threadId: string, uid: string): Promise<DirectMessage[]> {
  const [sent, received] = await Promise.all([
    getDocs(
      query(
        collection(db, DIRECT_MESSAGES),
        where('threadId', '==', threadId),
        where('fromUid', '==', uid),
        orderBy('createdAt', 'asc')
      )
    ),
    getDocs(
      query(
        collection(db, DIRECT_MESSAGES),
        where('threadId', '==', threadId),
        where('toUid', '==', uid),
        orderBy('createdAt', 'asc')
      )
    ),
  ]);
  const byId = new Map<string, DirectMessage>();
  for (const d of [...sent.docs, ...received.docs]) {
    byId.set(d.id, toDoc<DirectMessage>(d.id, d.data()));
  }
  return Array.from(byId.values()).sort((a, b) => a.createdAt - b.createdAt);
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
  const threadId = canonicalDirectMessageThreadId(uid, toUid);
  const threadRef = doc(db, DIRECT_MESSAGE_THREADS, threadId);
  let threadReady = false;
  try {
    const threadSnap = await getDoc(threadRef);
    if (threadSnap.exists()) {
      assertThreadMatchesParticipants(
        toDoc<DirectMessageThread>(threadSnap.id, threadSnap.data()),
        uid,
        toUid
      );
      threadReady = true;
    }
  } catch {
    // Missing docs are not readable; create path handles new threads.
  }
  if (!threadReady) {
    try {
      await setDoc(threadRef, { participantA, participantB });
    } catch {
      const retry = await getDoc(threadRef);
      if (!retry.exists()) {
        throw new Error('Could not start conversation');
      }
      assertThreadMatchesParticipants(
        toDoc<DirectMessageThread>(retry.id, retry.data()),
        uid,
        toUid
      );
    }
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
