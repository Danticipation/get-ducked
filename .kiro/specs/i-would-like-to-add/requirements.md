# Requirements: Forum feature (spec i-would-like-to-add)

## Goal

Add a forum to Duck U. Signed-in users can browse subjects and their conversations, create new subjects, create conversations in any subject, reply to conversations, report or flag inappropriate content, and send direct 1-to-1 messages to other users. An AI Moderator automatically flags and removes inappropriate content.

## Requirements

### 1. Browse forum subjects and conversations

User story: As a signed-in user, I want to browse forum subjects and see their conversations, so that I can read what others are discussing.

Acceptance criteria:

- WHEN the forum is opened, THEN the system shows the list of subjects with each subject's conversation count.
- IF the user taps a subject, THEN the system shows that subject's conversations, newest first.
- The system SHALL order conversations by creation time, newest first.

### 2. Create a subject

User story: As a signed-in user, I want to create a new subject, so that I can start a new discussion area.

Acceptance criteria:

- WHEN a signed-in user submits a new subject with a title and optional description, THEN the system creates the subject.
- The system SHALL require a non-empty title for a new subject.

### 3. Create a conversation in a subject

User story: As a signed-in user, I want to create a conversation in a subject, so that I can start a discussion thread.

Acceptance criteria:

- WHEN a signed-in user creates a conversation in a subject with a title and initial message, THEN the system creates the thread and the initial message as a post.
- The system SHALL require a non-empty title for a new conversation.

### 4. Reply in a conversation

User story: As a signed-in user, I want to reply to a conversation with a new message, so that I can join the discussion.

Acceptance criteria:

- WHEN a signed-in user posts a message in a conversation, THEN the system adds the message as a post to that conversation, authored by the user, with the current time.
- IF a conversation has no visible posts, THEN the conversation SHALL NOT appear in the subject's conversation list.

### 5. Report or flag content

User story: As a signed-in user, I want to report or flag a post or a conversation, so that inappropriate content can be removed.

Acceptance criteria:

- WHEN a signed-in user flags a post or a conversation, THEN the system records a flag with the flagging user and an optional reason.
- IF a flag exists, THEN the system SHALL let users who can resolve flags (moderators and admins) see the flag and its reason.
- The system SHALL prevent a user from flagging their own post or conversation.

### 6. AI Moderator auto-flags and removes inappropriate content

User story: As a signed-in user, I want an AI Moderator that automatically flags and removes inappropriate content, so that bad posts do not pollute the forum.

Acceptance criteria:

- WHEN a post is created, the system SHALL check the post body against a fixed list of moderator keyword rules.
- IF a post matches a moderator keyword rule, THEN the system SHALL hide the post from all users and record a moderation action on the post.
- IF all visible posts of a conversation are removed, THEN the conversation SHALL no longer appear in the subject's conversation list.
- The system SHALL NOT hide a post that does not match a moderator keyword rule.

### 7. Direct 1-to-1 messages

User story: As a signed-in user, I want to send a direct message to another user, so that I can contact them privately.

Acceptance criteria:

- WHEN a signed-in user starts a direct message with another signed-in user, THEN the system creates a 1-to-1 conversation between the two users.
- IF a user opens their direct message list, THEN the system SHALL show only their own direct message conversations and the other participant.

### 8. Sign-in required

User story: As a signed-in user, I want the forum and direct messages to work for me only when signed in, so that unknown users cannot read or write forum data.

Acceptance criteria:

- WHEN the user is not signed in, THEN the app shows the Auth screen and none of the forum or direct message features are available.

## Non-functional requirements

- Security: all forum and direct message reads and writes SHALL require an authenticated user. Firestore rules SHALL enforce ownership for writes (authors and flag resolvers only).
- Performance: forum lists SHALL use timestamp-descending queries with limits.
- Platform: the forum SHALL be delivered as an Expo web route, following the existing dark theme, navigation patterns, and service layer under `src/`.
