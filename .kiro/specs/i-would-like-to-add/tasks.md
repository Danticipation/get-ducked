# Tasks: Forum feature (spec i-would-like-to-add)

Ordered, incremental tasks. Each task references the requirements it implements.

- [x] **Task 1: Add forum data types to `src/types/index.ts`.** _Requirements: 1, 2, 3, 4, 5, 6, 7, 8_
  - Add the interfaces `ForumSubject`, `ForumThread`, `ForumPost`, `ForumFlag`, `DirectMessageThread`, and `DirectMessage` with the fields listed in `design.md`.
  - Verify: `npx tsc --noEmit` at the repo root.

- [x] **Task 2: Add the moderator keyword rule list in `functions/src/forumModerationRules.ts`.** _Requirements: 6_
  - Create the file with a fixed array of banned keyword strings.
  - Verify: `cd functions && npx tsc --noEmit`.

- [x] **Task 3: Add the forum post moderator Cloud Function.** _Requirements: 6_
  - In `functions/src/index.ts`, add a Firestore trigger on `forumPosts/{postId}` create.
  - The trigger checks the post body against the rules; if a keyword matches, it sets `isHidden = true` on the post and creates a document in the `forumModeration` collection: `{ targetType: 'post', targetId: postId, reason: <matched rule>, createdAt }`.
  - Verify: `cd functions && npm run build`.

- [x] **Task 4: Add `src/services/forumService.ts` with subject, thread, post, and flag operations.** _Requirements: 1, 2, 3, 4, 5, 6, 8_
  - Implement: `listForumSubjects`, `listForumThreads(subjectId)`, `listForumPosts(threadId)`, `createForumSubject`, `createForumThread`, `addForumPost`, `flagForumContent`, `listOpenFlags`, `resolveFlag`.
  - Enforce input validation (non-empty subject title, non-empty thread title, non-empty post body).
  - Filter out hidden posts; hide threads that have no visible posts.
  - Reject flagging a user's own post or thread.
  - Verify: `npx tsc --noEmit`.

- [x] **Task 5: Add `src/services/messageService.ts` with direct message operations.** _Requirements: 7, 8_
  - Implement: `listDirectMessageThreads(uid)`, `listDirectMessageMessages(threadId)`, `sendDirectMessage(toUid, body)`.
  - Require a signed-in user; reject a message to oneself.
  - Verify: `npx tsc --noEmit`.

- [x] **Task 6: Add the Forum tab and the forum screens.** _Requirements: 1, 3, 4, 8_
  - Add a "Forum" tab to the bottom tab navigator in `App.tsx` (tab icon per the existing pattern).
  - Add `src/screens/ForumScreen.tsx` (subject list), `src/screens/SubjectScreen.tsx` (thread list for a subject), and `src/screens/ThreadScreen.tsx` (post list, reply box, flag buttons).
  - Use the service layer and the existing dark theme.
  - Verify: `npx tsc --noEmit`; manual check on the Expo web target.

- [x] **Task 7: Add the direct message UI reachable from Profile.** _Requirements: 7_
  - Add a Messages entry on the Profile screen that opens a direct message list screen.
  - Add `src/screens/MessagesScreen.tsx`: list the current user's direct message threads, open a thread to read its messages, and send a new message.
  - Verify: manual check on the Expo web target.

- [x] **Task 8: Update Firestore rules for the forum and message collections.** _Requirements: 5, 8_
  - Require authentication for all new collections: `forumSubjects`, `forumThreads`, `forumPosts`, `forumFlags`, `forumModeration`, `directMessageThreads`, `directMessages`.
  - Restrict writes to the author of a subject/thread/post.
  - Restrict flag resolution to users with `isAdmin` true on their profile.
  - Forbid flagging one's own post or thread.
  - Forbid direct messages to oneself.
  - Verify: `firebase deploy --only firestore:rules --dry-run` if a Firebase project is linked; otherwise review the rules syntax.

- [x] **Task 9: Final verification pass.** _Requirements: 1, 2, 3, 4, 5, 6, 7, 8_
  - Run `npx tsc --noEmit` at the repo root.
  - Run `npx expo lint`.
  - Run `cd functions && npm run build`.
  - Manual check on the Expo web target: sign in, create a subject, create a thread with an initial post, reply in a thread, flag a post, and exchange a direct message.
