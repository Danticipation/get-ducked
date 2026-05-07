# Duck U

> **Don't be Wack, Do Quack!**
>
> A gamified IRL duck-sharing game for Jeep owners. Scan another player's QR sticker, pick a duck to give them, earn points, unlock rare ducks, climb the leaderboard.

---

## Status

| Feature | Status |
|---|---|
| Auth (signup / signin / persistence / show-password / forgot-password) | Done |
| Onboarding + QR generation | Done |
| Profile (read / edit / realtime sync / Instagram link / rig bio) | Done |
| Rig photo upload (Firebase Storage) | Done |
| Scanner (single-fire lock, duck picker, storied messaging) | Done |
| Duck inventory (13 types, 4 rarity tiers, unlock engine) | Done |
| Duck picker modal (choose which duck to give) | Done |
| Duck unlock celebration modal | Done |
| Cloud Function scoring (first-duck, night owl, revenge, chains) | Done |
| Cloud Function unlock engine (auto-unlocks ducks based on play) | Done |
| Weekly leaderboard snapshot (scheduled Sunday 00:00 UTC) | Done |
| Three-tab navigation (Home / Leaderboard / Profile) | Done |
| Recent Ducks feed with duck images inline | Done |
| Storied event messaging (chain / revenge / night / morning) | Done |
| Quack sound + haptic feedback on duck | Done |
| Dark theme (pitch black + yellow) | Done |
| Custom app icon + splash + tab icons | Done |
| Web companion at ducku.app/profile/{uid} | Done |
| Native share sheet ("Share my QR") | Done |
| EAS dev build (Android APK) | Done |
| Firestore rules + indexes + storage rules deployed | Done |
| Push notifications | Pending |
| iOS build | Pending (Apple Dev account needed) |
| Google Play submission | Pending |

---

## Stack

- **Client:** React Native / Expo SDK 54, TypeScript, React Navigation v7
- **Auth:** Firebase Auth (email/password, persisted via AsyncStorage)
- **DB:** Cloud Firestore (realtime `onSnapshot` for profile sync)
- **Storage:** Firebase Storage (rig photo uploads)
- **Backend:** Firebase Cloud Functions (v1, TS, Node 20)
- **Camera + QR:** expo-camera
- **QR generation:** react-native-qrcode-svg
- **Sound:** expo-av (bundled .wav)
- **Haptics:** expo-haptics
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- 
- (�Nto:** expo-image-picker
- **Build:** EAS Build (profile: development, Android APK)
- **Website:** Next.js 16 / Tailwind / Netlify (ducku.app)

---

## Repo layout

```
.
├── App.tsx                   # Root navigator, tab bar, unlock modal
├── index.tsx                  # Expo entry point
├── app.json                   # Expo config
├── eas.json                   # EAS Build profiles
├── metro.config.js            # Audio asset extensions
├── firebase.json             # Firebase CLI config
├── firestore.rules           # Security rules (public profile reads)
├── firestore.indexes.json    # Composite indexes
├── storage.rules             # Storage rules (rig photos)
├── functions/                # Cloud Functions (scoring + unlock engine)
├── assets/
│  ├── duck-*.png               # 13 duck illustrations
│  ├── tab-*.png                # Custom tab bar icons
│  ├── icon.png                 # App icon
│  ├── splash.png               # Splash screen
│  └── sounds/quack.wav         # Quack sound effect
├── src/
│  ├── config/firebase.ts       # Firebase init (AsyncStorage persistence)
│  ├── constants/
│  │  ├── theme.ts               # Dark theme colors
│  │  ├── ducks.ts               # Duck registry (13 types, rarities, unlock hints)
│  │  └── env.ts                 # Env readers
│  ├── contexts/AuthContext.tsx  # Realtime profile sync via onSnapshot
│  ├── components/
│  │  ├── DuckPicker.tsx         # Duck selection modal
│  │​​└── DuckUnlockedModal.tsx  # Unlock celebration
│  ├── screens/
│  │  ├── AuthScreen.tsx        # Dark theme, show/hide pwd, forgot pwd
│  │  ├── OnboardingScreen.tsx   # Duck name + QR generation
│  │  ├── HomeScreen.tsx         # Stats, scan-a-duck CTA, recent feed
│  │  ├── ScannerScreen.tsx      # Camera, duck picker, quack+haptic
│  │  ├── LeaderboardScreen.tsx  # Weekly + all-time
│  │  └── ProfileScreen.tsx      # Bio, rig details, QR, share
│  ├── services/
│  │  ├── duckService.ts         # recordDuck + getRecentDucks
│  │  ├── userService.ts         # CRUD + leaderboards
│  │  └── photoService.ts        # Rig photo upload to Storage
│  ├── types/index.ts           # UserProfile, DuckEvent, etc.
│  └── utils/
│     ├── qr.ts                   # QR payload gen/parse
│     └── storyMessages.ts        # Storied headlines + feed lines
└── docs/plans/               # Original design + implementation plans
```

---

## Duck inventory

13 unique duck types across 4 rarity tiers:

| Duck | Rarity | Unlock Condition |
|---|---|---|
| Classic | Common | Starter |
| Trail | Common | Starter |
| Racer | Common | Starter |
| Night | Uncommon | 3 night ducks (10PM-5AM) |
| Nerd | Uncommon | 50+ total points |
| Jeep | Uncommon | Add Jeep nickname to profile |
| Business | Uncommon | Duck 10 different people |
| Punk | Rare | Get revenge on 3 different players |
| Blue | Rare | Hit a 5-duck streak |
| Green | Rare | Duck someone before 6AM |
| Red | Rare | Land a 3+ chain |
| Purple | Rare | 200+ total points |
| VIP | Legendary | Reach Supreme Duckinator rank |

---

## Scoring rules

| Event | Points |
|---|---|
| First time ducking a new user | +5 |
| Regular duck | +3 |
| Night Owl bonus (10PM-6AM UTC) | +2 |
| Revenge (they ducked you first) | double points |
| Duck chain (3+ in a row) | +10 bonus + double |
| Self-duck (shame!) | -5 |

---

## Local development

### Prerequisites
- Node 20.19+
- Firebase CLI (`npm i -g firebase-tools`)
- EAS CLI (`npm i -g eas-cli`)

### Setup

```sh
npm install
cp .env.example .env
# Edit .env with Firebase project config
```

### Run client (dev build)

```sh
npx expo start --dev-client
```

### Deploy Firebase

```sh
firebase deploy --only firestore:rules,firestore:indexes
firebase deploy --only storage
firebase deploy --only functions
```

### Build Android dev APK

```sh
eas build --profile development --platform android
```

---

## Web companion

Each user has a public profile page at `https://ducku.app/profile/{uid}` showing their name, rank, stats, and a scannable QR code. Built with Next.js 16 / Tailwind, hosted on Netlify. Source: [Danticipation/Duck-U-Website](https://github.com/Danticipation/Duck-U-Website).

---

## Next steps

1. Push notifications (makes getting ducked buzz your pocket)
2. Tappable ducker link in feed (tap to view profile + plot revenge)
3. iOS build (requires Apple Developer account)
4. Google Play submission
5. Global activity feed
6. Location tagging on duck events
7. Proximity signal ("2 players nearby")
8. Rivalry system (auto-generated top rival)
9. Cosmetic monetization (profile themes, special duck skins)

---

_Consolidated from [Danticipation/Duck-U](https://github.com/Danticipation/Duck-U) (archived) on 2026-04-28. Original design plans under `docs/plans/`._
