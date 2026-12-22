import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useAuth } from '../contexts/AuthContext';
import { updateUserProfile } from '../services/userService';
import { getProfileQRPayload } from '../utils/qr';
import { theme } from '../constants/theme';

const DUCK_CLASSIC = require('../../assets/duck-classic.png');

export default function OnboardingScreen({ onComplete }: { onComplete: () => void }) {
  const { user, profile, refreshProfile } = useAuth();
  const [username, setUsername] = useState(profile?.username ?? 'JeepQuack42');
  const [saving, setSaving] = useState(false);
  const [qrReady, setQrReady] = useState(false);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await updateUserProfile(user.uid, { username, displayName: username, onboarded: true });
      await refreshProfile();
      setQrReady(true);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Unknown error';
      Alert.alert('Error', 'Could not save profile: ' + msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDone = () => {
    onComplete();
  };

  if (!qrReady) {
    return (
      <View style={styles.container}>
        <Image source={DUCK_CLASSIC} style={styles.duckImage} resizeMode="contain" />
        <Text style={styles.title}>Pick your duck name</Text>
        <Text style={styles.subtitle}>This is how other duckers will know you.</Text>
        <TextInput
          style={styles.input}
          value={username}
          onChangeText={setUsername}
          placeholder="JeepQuack42"
          placeholderTextColor={theme.textMuted}
          autoCapitalize="none"
        />
        <TouchableOpacity
          style={[styles.button, saving ? styles.buttonDisabled : null]}
          onPress={handleSave}
          disabled={saving}
          activeOpacity={0.7}
        >
          {saving ? (
            <ActivityIndicator color={theme.bg} />
          ) : (
            <Text style={styles.buttonText}>Generate my QR</Text>
          )}
        </TouchableOpacity>
      </View>
    );
  }

  const qrValue = user ? getProfileQRPayload(user.uid) : '';

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Your Duck QR</Text>
      <Text style={styles.subtitle}>Scan this to get ducked!</Text>
      <View style={styles.qrWrap}>
        <QRCode value={qrValue} size={240} backgroundColor="#ffffff" color="#0A0A0A" />
      </View>
      <TouchableOpacity style={styles.button} onPress={handleDone} activeOpacity={0.7}>
        <Text style={styles.buttonText}>Let&apos;s go</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: 'center', backgroundColor: theme.bg },
  duckImage: { width: 120, height: 120, alignSelf: 'center', marginBottom: 20 },
  title: { fontSize: 24, fontWeight: '900', marginBottom: 4, textAlign: 'center', color: theme.text },
  subtitle: { fontSize: 14, marginBottom: 24, textAlign: 'center', color: theme.textSub },
  input: {
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    marginBottom: 16,
    backgroundColor: theme.card,
    color: theme.text,
  },
  qrWrap: { alignItems: 'center', marginVertical: 24, backgroundColor: '#fff', borderRadius: 16, padding: 16, alignSelf: 'center' },
  button: {
    backgroundColor: theme.accent,
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 12,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: theme.bg, fontWeight: '700', fontSize: 16 },
});
