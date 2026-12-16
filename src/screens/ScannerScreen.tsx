import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Image,
  Share,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { Audio } from 'expo-av';
import { useAuth } from '../contexts/AuthContext';
import { parseProfileFromQR } from '../utils/qr';
import { recordDuck } from '../services/duckService';
import { getUserProfile } from '../services/userService';
import { postScanHeadline } from '../utils/storyMessages';
import { DUCK_REGISTRY, DUCK_IMAGES } from '../constants/ducks';
import DuckPicker from '../components/DuckPicker';
import { theme } from '../constants/theme';

const QUACK = require('../../assets/sounds/quack.wav');

async function playQuack() {
  try {
    await Audio.setAudioModeAsync({
      playsInSilentModeIOS: true,
      shouldDuckAndroid: true,
      staysActiveInBackground: false,
    });
    const { sound } = await Audio.Sound.createAsync(QUACK);
    await sound.setVolumeAsync(1.0);
    await sound.playAsync();
    sound.setOnPlaybackStatusUpdate((s) => {
      if (s.isLoaded && s.didJustFinish) sound.unloadAsync().catch(() => {});
    });
  } catch (e) {
    console.warn('quack failed:', e);
  }
}

async function successBuzz() {
  try { await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } catch (_) {}
}

async function failBuzz() {
  try { await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error); } catch (_) {}
}

type ScanStage =
  | 'scanning'
  | 'picking'
  | 'processing'
  | 'result';

export default function ScannerScreen({ onBack }: { onBack: () => void }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [stage, setStage] = useState<ScanStage>('scanning');
  const [pendingTarget, setPendingTarget] = useState<{ uid: string; name: string } | null>(null);
  const [lastResult, setLastResult] = useState<{
    headline: string;
    points?: number;
    tags?: string[];
    duckType?: string;
    duckName?: string;
  } | null>(null);
  const { user, profile } = useAuth();
  const scanLockRef = useRef(false);

  const handleBarCodeScanned = useCallback(
    async ({ data }: { data: string }) => {
      if (scanLockRef.current) return;
      if (!user) return;
      scanLockRef.current = true;

      const toUid = parseProfileFromQR(data);
      if (!toUid) {
        failBuzz();
        Alert.alert('Quack Fail', 'Invalid or expired QR code.');
        scanLockRef.current = false;
        return;
      }

      if (toUid === user.uid) {
        failBuzz();
        setStage('processing');
        try {
          const result = await recordDuck({ fromUid: user.uid, toUid, duckType: 'classic' });
          setLastResult({
            headline: postScanHeadline({ targetName: 'yourself', isSelfDuck: true }),
            points: result.pointsAwarded ?? -5,
            tags: ['self-duck'],
            duckType: 'classic',
            duckName: 'Classic Duck',
          });
          setStage('result');
        } catch (e) {
          Alert.alert('Duck failed', 'Try again.');
          resetScanner();
        }
        return;
      }

      // Normal duck: look up target name, then show duck picker.
      try {
        const targetProfile = await getUserProfile(toUid);
        const name = targetProfile?.displayName || targetProfile?.username || 'them';
        setPendingTarget({ uid: toUid, name });
        setStage('picking');
      } catch (e) {
        failBuzz();
        Alert.alert('Duck failed', 'Could not look up target.');
        resetScanner();
      }
    },
    [user]
  );

  const handleDuckSelected = useCallback(
    async (duckId: string) => {
      if (!user || !pendingTarget) return;
      setStage('processing');
      try {
        const result = await recordDuck({
          fromUid: user.uid,
          toUid: pendingTarget.uid,
          duckType: duckId,
        });

        successBuzz();
        playQuack();

        const pts = result.pointsAwarded ?? 0;
        const duckInfo = DUCK_REGISTRY.find((d) => d.id === duckId);
        const headline = postScanHeadline({
          targetName: pendingTarget.name,
          isRevenge: result.isRevenge,
          chainLength: result.chainLength,
          timestampMs: Date.now(),
        });
        const tags: string[] = [];
        if (result.isRevenge) tags.push('revenge');
        if (result.chainLength && result.chainLength >= 3) {
          tags.push(`${result.chainLength}-chain`);
        }
        setLastResult({
          headline,
          points: pts,
          tags,
          duckType: duckId,
          duckName: duckInfo?.name || 'Classic Duck',
        });
        setStage('result');
      } catch (e) {
        failBuzz();
        const msg = e instanceof Error ? e.message : 'Try again.';
        Alert.alert('Duck failed', msg);
        resetScanner();
      }
    },
    [user, pendingTarget]
  );

  const handleShareResult = useCallback(async () => {
    if (!lastResult || !user) return;
    const ptsText =
      lastResult.points != null
        ? ` (${lastResult.points >= 0 ? '+' : ''}${lastResult.points} pts)`
        : '';
    const tagsText =
      lastResult.tags && lastResult.tags.length > 0
        ? ` ${lastResult.tags.map((t) => `#${t}`).join(' ')}`
        : '';
    const duckLabel = lastResult.duckName ? ` [${lastResult.duckName}]` : '';
    const profileUrl = `https://ducku.app/profile/${user.uid}`;
    const message = `${lastResult.headline}${duckLabel}${ptsText}${tagsText}\nJoin me on Duck U: ${profileUrl}`;

    try {
      await Share.share({ message, url: profileUrl });
    } catch (_) {
      // User dismissed share sheet or share unavailable.
    }
  }, [lastResult, user]);

  const resetScanner = () => {
    setLastResult(null);
    setPendingTarget(null);
    setStage('scanning');
    scanLockRef.current = false;
  };

  if (!permission) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.accent} />
        <Text style={styles.message}>Requesting camera...</Text>
      </View>
    );
  }
  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>We need camera access to scan duck QRs.</Text>
        <TouchableOpacity style={styles.button} onPress={requestPermission} activeOpacity={0.7}>
          <Text style={styles.buttonText}>Grant permission</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.backButton} onPress={onBack} activeOpacity={0.7}>
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={StyleSheet.absoluteFill}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={stage === 'scanning' ? handleBarCodeScanned : undefined}
      />
      <View style={styles.overlay}>
        <TouchableOpacity style={styles.backButton} onPress={onBack} activeOpacity={0.7}>
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>
        {stage === 'processing' ? (
          <View style={styles.resultCard}>
            <ActivityIndicator color={theme.accent} />
            <Text style={styles.resultText}>Ducking...</Text>
          </View>
        ) : null}
        {stage === 'result' && lastResult ? (
          <View style={styles.resultCard}>
            {lastResult.duckType && DUCK_IMAGES[lastResult.duckType] ? (
              <Image source={DUCK_IMAGES[lastResult.duckType]} style={styles.resultDuck} resizeMode="contain" />
            ) : null}
            <Text style={styles.resultText}>{lastResult.headline}</Text>
            {lastResult.tags && lastResult.tags.length > 0 ? (
              <Text style={styles.resultTags}>{lastResult.tags.map((t) => `#${t}`).join(' ')}</Text>
            ) : null}
            {lastResult.points != null ? (
              <Text style={styles.points}>{lastResult.points >= 0 ? '+' : ''}{lastResult.points} pts</Text>
            ) : null}
            <View style={styles.resultActions}>
              <TouchableOpacity style={styles.shareButton} onPress={handleShareResult} activeOpacity={0.7}>
                <Text style={styles.shareButtonText}>Share / Brag</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.button} onPress={resetScanner} activeOpacity={0.7}>
                <Text style={styles.buttonText}>Scan again</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}
      </View>
      {stage === 'picking' && pendingTarget ? (
        <DuckPicker
          unlockedDucks={profile?.unlockedDucks}
          targetName={pendingTarget.name}
          onSelect={handleDuckSelected}
          onCancel={resetScanner}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: theme.bg },
  message: { color: theme.text, marginBottom: 16, textAlign: 'center' },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, padding: 24, justifyContent: 'space-between' },
  resultActions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  button: { backgroundColor: theme.accent, paddingVertical: 14, paddingHorizontal: 18, borderRadius: 10, alignItems: 'center' },
  buttonText: { color: theme.bg, fontWeight: '700' },
  shareButton: {
    borderWidth: 1.5,
    borderColor: theme.accent,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 10,
    alignItems: 'center',
  },
  shareButtonText: { color: theme.accent, fontWeight: '700' },
  backButton: { backgroundColor: 'rgba(0,0,0,0.5)', padding: 12, borderRadius: 8, alignSelf: 'flex-start', marginTop: 40 },
  backButtonText: { color: theme.text, fontWeight: '600' },
  resultCard: { backgroundColor: 'rgba(10,10,10,0.85)', padding: 24, borderRadius: 16, alignItems: 'center', gap: 6 },
  resultDuck: { width: 64, height: 64, marginBottom: 4 },
  resultText: { color: theme.text, fontSize: 18, textAlign: 'center' },
  resultTags: { color: theme.textSub, fontSize: 12, textAlign: 'center' },
  points: { color: theme.accent, fontSize: 24, fontWeight: 'bold', marginTop: 4 },
});