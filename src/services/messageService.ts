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
