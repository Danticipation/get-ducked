import * as functions from 'firebase-functions/v1';
import * as admin from 'firebase-admin';
import { MODERATION_KEYWORDS } from './forumModerationRules';

admin.initializeApp();

const db = admin.firestore();
const USERS = 'users';
const USER_PRIVATE_DOC = 'data';
const DUCK_EVENTS = 'duckEvents';
const LEADERBOARDS = 'leaderboards';
const FORUM_MODERATION = 'forumModeration';

const BASE_FIRST_DUCK = 5;
const BASE_REGULAR = 3;
const NIGHT_OWL_BONUS = 2;
const REVENGE_MULTIPLIER = 2;
const CHAIN_BONUS = 10;
const SELF_DUCK_PENALTY = -5;

const DEFAULT_DUCKS = ['classic', 'trail', 'racer'];

// Keep this order in sync with SPECIAL_DUCKS in src/constants/ducks.ts.
// Each duck unlocks at a total-points milestone.
const SPECIAL_DUCK_IDS = [
  'alien', 'astronaut', 'beetlejuice', 'biker', 'black-cat', 'bodybuilder',
  'cheshire', 'chola', 'cholo', 'construction', 'cop', 'devil', 'dog',
  'el-jefe', 'female-body-builder', 'fireman', 'hillary', 'hipster',
  'jessica-rabbit', 'little-black-dress', 'medusa', 'patriotic', 'pickle-rick',
  'pirate', 'posh', 'pretensious', 'skeleton', 'trump', 'wednesday',
];
const SPECIAL_DUCK_START_POINTS = 25;
const SPECIAL_DUCK_STEP_POINTS = 25;

function getRankTitle(totalPoints: number): string {
  if (totalPoints >= 200) return 'Supreme Duckinator';
  if (totalPoints >= 50) return 'Quack Assassin';
  if (totalPoints >= 10) return 'Quack Lord';
  return 'Sitting Duck';
}

function isNightOwl(ts: admin.firestore.Timestamp): boolean {
  const d = ts.toDate();
  const hour = d.getUTCHours();
  return hour >= 22 || hour < 6;
}

function isEarlyBird(ts: admin.firestore.Timestamp): boolean {
  const d = ts.toDate();
  const hour = d.getUTCHours();
  return hour >= 5 && hour < 6;
}

/**
 * Check unlock conditions and return newly earned duck IDs.
 * Cheap checks (no extra reads) run first; expensive queries only
 * run if the player doesn't already own that duck.
 */
async function checkUnlocks(
  fromUid: string,
  fromData: any,
  totalPoints: number,
  bestStreak: number,
  rankTitle: string,
  isRevenge: boolean,
  chainLength: number,
  timestamp: admin.firestore.Timestamp
): Promise<string[]> {
  const current = new Set<string>(
    Array.isArray(fromData?.unlockedDucks) ? fromData.unlockedDucks : DEFAULT_DUCKS
  );
  const newDucks: string[] = [];

  // --- Cheap checks (zero extra reads) ---

  // Nerd: 50+ points
  if (!current.has('nerd') && totalPoints >= 50) {
    newDucks.push('nerd');
  }

  // Purple: 200+ points
  if (!current.has('purple') && totalPoints >= 200) {
    newDucks.push('purple');
  }

  // VIP: Supreme Duckinator rank
  if (!current.has('vip') && rankTitle === 'Supreme Duckinator') {
    newDucks.push('vip');
  }

  // Blue: 5+ best streak
  if (!current.has('blue') && bestStreak >= 5) {
    newDucks.push('blue');
  }

  // Red: 3+ chain (current event)
  if (!current.has('red') && chainLength >= 3) {
    newDucks.push('red');
  }

  // Jeep: has jeep nickname on profile
  if (!current.has('jeep') && fromData?.jeepNickname) {
    newDucks.push('jeep');
  }

  // Green: ducked before 6AM (current event)
  if (!current.has('green') && isEarlyBird(timestamp)) {
    newDucks.push('green');
  }

  // Special collectible ducks: one per points milestone.
  SPECIAL_DUCK_IDS.forEach((id, i) => {
    if (!current.has(id) && totalPoints >= SPECIAL_DUCK_START_POINTS + i * SPECIAL_DUCK_STEP_POINTS) {
      newDucks.push(id);
    }
  });

  // --- Expensive checks (extra reads, only if not already unlocked) ---

  // Night: 3+ night ducks (10PM-5AM)
  if (!current.has('night')) {
    const nightSnap = await db
      .collection(DUCK_EVENTS)
      .where('fromUid', '==', fromUid)
      .orderBy('timestamp', 'desc')
      .limit(50)
      .get();
    let nightCount = 0;
    for (const d of nightSnap.docs) {
      const ts = d.data().timestamp as admin.firestore.Timestamp | undefined;
      if (ts && isNightOwl(ts)) nightCount++;
      if (nightCount >= 3) break;
    }
    if (nightCount >= 3) newDucks.push('night');
  }

  // Business: 10+ unique targets
  if (!current.has('business')) {
    const targetSnap = await db
      .collection(DUCK_EVENTS)
      .where('fromUid', '==', fromUid)
      .orderBy('timestamp', 'desc')
      .limit(100)
      .get();
    const uniqueTargets = new Set(targetSnap.docs.map((d) => d.data().toUid as string));
    if (uniqueTargets.size >= 10) newDucks.push('business');
  }

  // Punk: 3+ revenge events
  if (!current.has('punk')) {
    const revengeSnap = await db
      .collection(DUCK_EVENTS)
      .where('fromUid', '==', fromUid)
      .where('isRevenge', '==', true)
      .limit(3)
      .get();
    if (revengeSnap.size >= 3) newDucks.push('punk');
  }

  return newDucks;
}

export const processDuckEvent = functions.firestore
  .document(`${DUCK_EVENTS}/{eventId}`)
  .onCreate(async (snap, context) => {
    const eventId = context.params.eventId;
    const data = snap.data();

    if (data.processed === true) return;

    const fromUid = data.fromUid as string;
    const toUid = data.toUid as string;
    const timestamp = data.timestamp as admin.firestore.Timestamp;

    if (!fromUid || !toUid) return;

    const isSelfDuck = fromUid === toUid;
    let points = 0;
    let isRevenge = false;
    let chainLength = 0;

    if (isSelfDuck) {
      points = SELF_DUCK_PENALTY;
    } else {
      const [firstDuckSnap, revengeSnap, fromEventsSnap] = await Promise.all([
        db.collection(DUCK_EVENTS).where('toUid', '==', toUid).limit(1).get(),
        db.collection(DUCK_EVENTS).where('fromUid', '==', toUid).where('toUid', '==', fromUid).limit(1).get(),
        db.collection(DUCK_EVENTS).where('fromUid', '==', fromUid).orderBy('timestamp', 'desc').limit(10).get(),
      ]);

      const isFirstDuckOnUser = firstDuckSnap.empty || (firstDuckSnap.docs.length === 1 && firstDuckSnap.docs[0].id === eventId);
      const basePoints = isFirstDuckOnUser ? BASE_FIRST_DUCK : BASE_REGULAR;
      points = basePoints;

      if (isNightOwl(timestamp)) points += NIGHT_OWL_BONUS;
      if (!revengeSnap.empty) {
        isRevenge = true;
        points *= REVENGE_MULTIPLIER;
      }

      const fromEvents = fromEventsSnap.docs;
      if (fromEvents.length >= 3) {
        chainLength = fromEvents.length;
        points += CHAIN_BONUS;
        points *= 2;
      }
    }

    await snap.ref.update({
      pointsAwarded: points,
      isRevenge: isSelfDuck ? false : isRevenge,
      chainLength: chainLength || admin.firestore.FieldValue.delete(),
      processed: true,
    });

    const fromUserSnap = await db.collection(USERS).doc(fromUid).get();
    const toUserSnap = await db.collection(USERS).doc(toUid).get();
    const fromData = fromUserSnap.data();
    const toData = toUserSnap.data();

    const fromTotalPoints = (fromData?.totalPoints ?? 0) + points;
    const fromTotalDucksGiven = (fromData?.totalDucksGiven ?? 0) + 1;
    const toTotalDucksReceived = (toData?.totalDucksReceived ?? 0) + 1;

    const newStreak = (fromData?.currentStreak ?? 0) + 1;
    const newBestStreak = Math.max((fromData?.bestStreak ?? 0), newStreak);
    const newRankTitle = getRankTitle(fromTotalPoints);

    await db.collection(USERS).doc(fromUid).update({
      totalDucksGiven: fromTotalDucksGiven,
      totalPoints: fromTotalPoints,
      currentStreak: newStreak,
      bestStreak: newBestStreak,
      rankTitle: newRankTitle,
    });

    await db.collection(USERS).doc(toUid).update({
      totalDucksReceived: toTotalDucksReceived,
      currentStreak: 0,
    });

    // --- Duck unlock engine ---
    if (!isSelfDuck) {
      try {
        const newDucks = await checkUnlocks(
          fromUid,
          fromData,
          fromTotalPoints,
          newBestStreak,
          newRankTitle,
          isRevenge,
          chainLength,
          timestamp
        );
        // Ensure defaults exist before adding new unlocks.
        // arrayUnion on a missing field creates it with ONLY the new values,
        // so we initialize with defaults first if the field doesn't exist.
        const existingDucks = fromData?.unlockedDucks;
        if (!Array.isArray(existingDucks)) {
          await db.collection(USERS).doc(fromUid).update({
            unlockedDucks: [...DEFAULT_DUCKS, ...newDucks],
          });
        } else if (newDucks.length > 0) {
          await db.collection(USERS).doc(fromUid).update({
            unlockedDucks: admin.firestore.FieldValue.arrayUnion(...newDucks),
          });
        }

       // --- Push notification ---
        const fromDisplayName = fromData?.displayName ?? fromData?.username ?? 'Someone';
        const duckType = (data.duckType as string) || 'classic';
        const duckLabel = duckType.replace(/^\w/, (c) => c.toUpperCase());
        const toPrivateSnap = await db.collection(USERS).doc(toUid).collection('private').doc(USER_PRIVATE_DOC).get();
        const pushToken = (toPrivateSnap.data()?.pushToken as string | undefined)
          ?? (toData?.pushToken as string | undefined);
        if (pushToken) {
          const title = isRevenge ? '🔥 REVENGE DUCK!' : "🦆 You've been ducked!";
          const body = isRevenge
            ? `${fromDisplayName} got you back with a ${duckLabel} Duck (${points} pts)!`
            : `${fromDisplayName} dropped a ${duckLabel} Duck on you—scan them back for 2x Revenge!`;

          try {
            if (pushToken.startsWith('ExponentPushToken[') || pushToken.startsWith('ExpoPushToken[')) {
              await fetch('https://exp.host/--/api/v2/push/send', {
                method: 'POST',
                headers: {
                  'Accept': 'application/json',
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  to: pushToken,
                  sound: 'default',
                  title,
                  body,
                  channelId: 'default',
                  data: { eventId, fromUid, duckType, isRevenge },
                }),
              });
            } else {
              await admin.messaging().send({
                token: pushToken,
                notification: { title, body },
                data: { eventId, fromUid, duckType, isRevenge: String(isRevenge) },
              });
            }
         } catch (pushErr) {
            functions.logger.warn('Push notification failed', pushErr);
          }
        }
      } catch (err) {
        functions.logger.error('processDuckEvent unlock/push', err);
      }
    }
  });

function getWeekStart(d: Date): string {
  const day = d.getUTCDay();
  const diff = d.getUTCDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d);
  monday.setUTCDate(diff);
  return monday.toISOString().slice(0, 10);
}

export const weeklyLeaderboardSnapshot = functions.pubsub
  .schedule('0 0 * * 0')
  .timeZone('UTC')
  .onRun(async (_context) => {
    const now = new Date();
    const weekStartStr = getWeekStart(now);
    const weekStartDate = new Date(weekStartStr + 'T00:00:00.000Z');
    const weekEndDate = new Date(weekStartDate);
    weekEndDate.setUTCDate(weekEndDate.getUTCDate() + 7);

    const eventsSnap = await db
      .collection(DUCK_EVENTS)
      .where('timestamp', '>=', admin.firestore.Timestamp.fromDate(weekStartDate))
      .where('timestamp', '<', admin.firestore.Timestamp.fromDate(weekEndDate))
      .get();

    const scores: Record<string, number> = {};
    eventsSnap.docs.forEach((doc) => {
      const d = doc.data();
      const fromUid = d.fromUid as string;
      const pts = (d.pointsAwarded as number) ?? 0;
      if (fromUid) scores[fromUid] = (scores[fromUid] ?? 0) + pts;
    });

    const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    const batch = db.batch();
    sorted.forEach(([userId, score], index) => {
      const ref = db.collection(LEADERBOARDS).doc(`${weekStartStr}_${userId}`);
      batch.set(ref, { weekStart: weekStartStr, userId, score, rank: index + 1 });
    });
    await batch.commit();
  });

async function migrateUserSecrets(
  uid: string,
  data: Record<string, unknown>,
  ref: { update: (payload: Record<string, unknown>) => Promise<unknown> }
): Promise<void> {
  const privateRef = db.collection(USERS).doc(uid).collection('private').doc(USER_PRIVATE_DOC);
  const privateSnap = await privateRef.get();
  const existingPrivate = (privateSnap.data() ?? {}) as Record<string, unknown>;

  const privateUpdates: Record<string, unknown> = {};
  const publicDeletes: Record<string, unknown> = {};

  if ('pushToken' in data) {
    const publicToken =
      typeof data.pushToken === 'string' && data.pushToken.length > 0 ? data.pushToken : null;
    const hasPrivateToken =
      typeof existingPrivate.pushToken === 'string' && existingPrivate.pushToken.length > 0;
    if (publicToken && !hasPrivateToken) {
      privateUpdates.pushToken = publicToken;
    }
    publicDeletes.pushToken = admin.firestore.FieldValue.delete();
  }
  if ('isAdmin' in data) {
    const hasPrivateAdmin = typeof existingPrivate.isAdmin === 'boolean';
    if (typeof data.isAdmin === 'boolean' && !hasPrivateAdmin) {
      privateUpdates.isAdmin = data.isAdmin;
    }
    publicDeletes.isAdmin = admin.firestore.FieldValue.delete();
  }

  if (Object.keys(privateUpdates).length > 0) {
    await privateRef.set(privateUpdates, { merge: true });
  }
  if (Object.keys(publicDeletes).length > 0) {
    await ref.update(publicDeletes);
  }
}

export const listMessageRecipients = functions.https.onCall(async (_data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Sign in required');
  }
  const snap = await db.collection(USERS).get();
  return snap.docs.map((d: { id: string; data: () => { username?: unknown; displayName?: unknown } }) => {
    const data = d.data();
    return {
      uid: d.id,
      username: typeof data.username === 'string' ? data.username : '',
      displayName: typeof data.displayName === 'string' ? data.displayName : '',
    };
  });
});

export const sanitizeUserProfile = functions.firestore
  .document('users/{uid}')
  .onWrite(async (change, context) => {
    if (!change.after.exists) return;
    const data = change.after.data();
    if (!data || (!('pushToken' in data) && !('isAdmin' in data))) return;
    await migrateUserSecrets(context.params.uid, data, change.after.ref);
  });

export const cleanupUserPrivateOnDelete = functions.firestore
  .document('users/{uid}')
  .onDelete(async (_snap, context) => {
    try {
      await db
        .collection(USERS)
        .doc(context.params.uid)
        .collection('private')
        .doc(USER_PRIVATE_DOC)
        .delete();
    } catch {
      // Best-effort cleanup; orphaned private docs are harmless once the public user is gone.
    }
  });

export const migrateUserSecretsSweep = functions.pubsub
  .schedule('every 60 minutes')
  .onRun(async () => {
    const snap = await db.collection(USERS).get();
    for (const userDoc of snap.docs as Array<{ id: string; data: () => Record<string, unknown>; ref: { update: (payload: Record<string, unknown>) => Promise<unknown> } }>) {
      const data = userDoc.data();
      if ('pushToken' in data || 'isAdmin' in data) {
        await migrateUserSecrets(userDoc.id, data, userDoc.ref);
      }
    }
  });

export const processForumPost = functions.firestore
  .document('forumPosts/{postId}')
  .onCreate(async (snap, context) => {
    const data = snap.data();
    if (!data || data.isHidden === true) return;
    const body = (data.body as string) || '';
    const lower = body.toLowerCase();
    const matched = MODERATION_KEYWORDS.find((k) => lower.includes(k.toLowerCase()));
    if (!matched) return;
    await snap.ref.update({ isHidden: true });
    await db.collection(FORUM_MODERATION).add({
      targetType: 'post',
      targetId: context.params.postId,
      reason: matched,
      createdAt: admin.firestore.Timestamp.now(),
    });
  });
