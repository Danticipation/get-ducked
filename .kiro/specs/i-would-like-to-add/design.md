# Design: Forum feature (spec i-would-like-to-add)

## Overview

The forum is delivered as an Expo web route (decision: "Expo web route"). The app already targets web (`expo start --web`, `react-native-web`), so the forum is built with the same React Native components, dark theme, and service layer used by the existing screens. The design reuses the existing patterns: `src/services/*` for data access, `src/screens/*` for UI, Firestore for storage, and Cloud Functions (v1, TypeScript) for the AI Moderator.

How the design satisfies the requirements:

- R1, R3, R4: subjects, threads, and posts are listed from Firestore queries; threads with no visible posts are filtered out of the subject thread list.
- R2: a subject creation form validates a non-empty title.
- R5: any signed-in user can flag a post or thread (except their own content); flags are readable only by users who can resolve them (admins/moderators).
- R6: a Cloud Function inspects every new post body against a fixed rule list and, on a match, marks the post hidden and writes a moderation record.
- R7: direct messages are 1-to-1 conversations between two signed-in users.
- R8: all access goes through the existing AuthProvider gate; Firestore rules require authentication for every forum and message read/write.

## Decisions

1. Forum surface: Expo web route.
   - Rationale: the app already runs on web, so one codebase serves native and web; no separate web project is introduced.
2. AI Moderator: rule-based keyword filter in a Cloud Function.
   - Rationale: the user's request says "AI Moderator" but no LLM credentials exist in this repo; a fixed keyword rule list in the functions package satisfies "automatically flags and removes" without new external dependencies. External LLM API and manual-only were rejected options.
3. Direct messages: 1-to-1 only.
   - Rationale: the request says "directly message each other"; group chats are out of scope.

## Architecture

Client (root app):

- Types: add to `src/types/index.ts`.
  - `ForumSubject { id, title, description?, createdBy, createdAt }`
  - `ForumThread { id, subjectId, title, createdBy, createdAt }`
  - `ForumPost { id, threadId, authorUid, body, createdAt, isHidden }`
  - `ForumFlag { id, targetType: 'post' | 'thread', targetId, flaggedBy, reason?, status: 'open' | 'resolved', resolvedBy?, resolvedAt? }`
  - `DirectMessageThread { id, participantA, participantB }`
  - `DirectMessage { id, threadId, fromUid, toUid, body, createdAt }`
- Services: `src/services/forumService.ts` and `src/services/messageService.ts`, following the patterns in `src/services/duckService.ts` (Firestore `collection`/`query`/`orderBy`/`limit`, `db` from `src/config/firebase.ts`).
- Screens: `src/screens/ForumScreen.tsx` (subject list), `src/screens/SubjectScreen.tsx` (thread list for a subject), `src/screens/ThreadScreen.tsx` (posts, reply composer, flag actions), `src/screens/MessagesScreen.tsx` (direct message threads and conversation). Navigation changes in `App.tsx` only (new Forum tab; a Messages entry on Profile).
- Navigation: add a "Forum" tab to the bottom tab navigator in `App.tsx` (reuse the existing tab icon pattern; a new tab icon asset may be needed). The Messages screen is reachable from the Profile tab.

Cloud Function (functions/src):

- Add a Firestore trigger on `forumPosts/{postId}` create, next to the existing `processDuckEvent` trigger in `functions/src/index.ts`.
- Keyword rules: a fixed array of banned keyword strings in `functions/src/forumModerationRules.ts`.
- On post create: if the body contains a banned keyword, set `isHidden = true` on the post and create a document in the `forumModeration` collection: `{ targetType: 'post', targetId: postId, reason: <matched rule>, createdAt }`.

Firestore collections:

- `forumSubjects/{subjectId}`: subject fields.
- `forumThreads/{threadId}`: thread fields.
- `forumPosts/{postId}`: post fields, including `isHidden`.
- `forumFlags/{flagId}`: flag fields.
- `forumModeration/{actionId}`: moderator records for auto-hidden posts.
- `directMessageThreads/{threadId}`: thread doc; `threadId` is the two participant uids sorted and joined with `_`.
- `directMessages/{messageId}`: direct message fields.

Visibility rules:

- A post is visible if `isHidden` is not true.
- A thread is visible only if at least one of its posts is visible.
- A subject is visible to all signed-in users.
- Flags are visible only to users who can resolve flags (users with `isAdmin` true on their profile). All signed-in users can create flags on content they did not author.

Service interfaces (signatures are the implementation contract):

```ts
listForumSubjects(): Promise<ForumSubject[]>
listForumThreads(subjectId): Promise<ForumThread[]>  // visible threads only
listForumPosts(threadId): Promise<ForumPost[]>  // visible posts only
createForumSubject(title: string, description?: string): Promise<ForumSubject>
createForumThread(subjectId: string, title: string, initialBody: string): Promise<ForumThread>  // creates thread plus first post
addForumPost(threadId: string, body: string): Promise<ForumPost>
flagForumContent(targetType: 'post' | 'thread', targetId: string, reason?: string): Promise<ForumFlag>
listOpenFlags(): Promise<ForumFlag[]>  // callers must be admins/moderators
resolveFlag(flagId: string, resolverUid: string): Promise<ForumFlag>
listDirectMessageThreads(uid: string): Promise<DirectMessageThread[]>
listDirectMessageMessages(threadId: string): Promise<DirectMessage[]>
sendDirectMessage(toUid: string, body: string): Promise<DirectMessage>  // requires toUid != uid
```

## Error handling

- Client validation before Firestore writes: non-empty subject title, non-empty thread title, non-empty post body; a violation shows a message and writes nothing.
- Direct message requires two distinct signed-in users.
- Firestore rules (firestore.rules) require authentication for all forum and message collections; writes are restricted to the author of a subject/thread/post, and to admins/moderators for flag resolution. Rules must also forbid flagging one's own post or thread.
- A missing or invalid target id (deleted subject/thread) results in an empty list, not a crash.

## Testing strategy

There is no test suite in this repo. Verification for each task uses:

- Root: `npx tsc --noEmit`
- Root: `npx expo lint`
- Functions: `cd functions && npm run build`

Manual verification on the Expo web target (`npx expo start --web --port 8081 --non-interactive`): sign in, create a subject, create a thread with an initial post, reply in a thread, flag a post, and exchange a direct message.

## Data flow diagram

```mermaid
flowchart TD
  A[User opens Forum tab] --> B[listForumSubjects]
  B --> C[Subject list]
  C --> D[listForumThreads subjectId]
  D --> E{Thread has a visible post?}
  E -- No --> F[Hide thread]
  E -- Yes --> G[listForumPosts threadId]
  G --> H[Post list with flag/reply actions]
  H --> I[flagForumContent or addForumPost]
  J[New forumPost] --> K[Cloud Function checks keyword rules]
  K --> L{isHidden set?}
  L -- Yes --> M[Write forumModeration record]
  N[sendDirectMessage] --> O[1-to-1 thread doc + directMessages]
```
