import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Share,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { signOut } from 'firebase/auth';
import { auth } from '../config/firebase';
import { useAuth } from '../contexts/AuthContext';
import { updateUserProfile } from '../services/userService';
import { getProfileQRPayload } from '../utils/qr';
import { taglineForRank } from '../utils/storyMessages';
import { theme } from '../constants/theme';

function streakHint(current: number): string {
  if (current >= 5) return 'On a heater!';
  if (current >= 3) return 'Nice run. 1 more for bonus';
  if (current >= 1) return 'Keep it alive.';
  return 'Start a streak!';
}

export default function ProfileScreen() {
  const { user, profile } = useAuth();
  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState(profile?.username ?? '');
  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [jeepNickname, setJeepNickname] = useState(profile?.jeepNickname ?? '');
  const [jeepColor, setJeepColor] = useState(profile?.jeepColor ?? '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setUsername(profile?.username ?? '');
    setDisplayName(profile?.displayName ?? '');
    setJeepNickname(profile?.jeepNickname ?? '');
    setJeepColor(profile?.jeepColor ?? '');
  }, [profile]);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await updateUserProfile(user.uid, { username, displayName, jeepNickname, jeepColor });
      setEditing(false);
    } catch (e) {
      Alert.alert('Error', 'Could not save.');
    } finally {
      setSaving(false);
    }
  };

  const handleShareQR = async () => {
    if (!user) return;
    const url = `https://ducku.app/profile/${user.uid}`;
    const display = profile?.displayName || profile?.username || 'me';
    try {
      await Share.share({
        message: `Duck ${display} on Duck U: ${url}`,
        url,
        title: 'Duck me on Duck U',
      });
    } catch (e) {
      Alert.alert('Share failed', 'Could not open the share sheet.');
    }
  };

  const handleSignOut = () => {
    signOut(auth);
  };

  const handleDataDeletion = () => {
    Alert.alert(
      'Delete my data',
      'This will remove your account and duck history. Contact support or use Firebase Console for full deletion.'
    );
  };

  if (!profile || !user) return null;

  const qrValue = getProfileQRPayload(user.uid);
  const currentStreak = profile.currentStreak ?? 0;
  const bestStreak = profile.bestStreak ?? 0;
  const tagline = taglineForRank(profile.rankTitle, currentStreak);
  const given = profile.totalDucksGiven ?? 0;
  const received = profile.totalDucksReceived ?? 0;
  const points = profile.totalPoints ?? 0;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Profile</Text>
      <View style={styles.avatarPlaceholder}>
        <Text style={styles.avatarLetter}>
          {(profile.displayName || profile.username || 'D').trim().charAt(0).toUpperCase()}
        </Text>
      </View>
      {editing ? (
        <View>
          <TextInput style={styles.input} value={username} onChangeText={setUsername} placeholder="Username" placeholderTextColor={theme.textMuted} />
          <TextInput style={styles.input} value={displayName} onChangeText={setDisplayName} placeholder="Display name" placeholderTextColor={theme.textMuted} />
          <TextInput style={styles.input} value={jeepNickname} onChangeText={setJeepNickname} placeholder="Jeep nickname" placeholderTextColor={theme.textMuted} />
          <TextInput style={styles.input} value={jeepColor} onChangeText={setJeepColor} placeholder="Jeep color" placeholderTextColor={theme.textMuted} />
          <TouchableOpacity style={styles.button} onPress={handleSave} disabled={saving} activeOpacity={0.7}>
            <Text style={styles.buttonText}>Save</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.outlineButton} onPress={() => setEditing(false)} activeOpacity={0.7}>
            <Text style={styles.outlineButtonText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View>
          <Text style={styles.displayName}>{profile.displayName || profile.username}</Text>
          <Text style={styles.rankTitle}>{profile.rankTitle}</Text>
          <Text style={styles.tagline}>{tagline}</Text>
          {profile.badges && profile.badges.length > 0 ? (
            <Text style={styles.badges}>{profile.badges.join(' - ')}</Text>
          ) : null}
          {profile.jeepNickname ? (
            <View style={styles.jeepCard}>
              <Text style={styles.jeepText}>
                Drives a {profile.jeepColor ? profile.jeepColor + ' ' : ''}{profile.jeepNickname}
              </Text>
            </View>
          ) : null}
          <View style={styles.statsGrid}>
            <View style={styles.statCell}>
              <Text style={styles.statValue}>{given}</Text>
              <Text style={styles.statLabel}>Given</Text>
            </View>
            <View style={styles.statCell}>
              <Text style={styles.statValue}>{received}</Text>
              <Text style={styles.statLabel}>Received</Text>
            </View>
            <View style={styles.statCell}>
              <Text style={styles.statValue}>{points}</Text>
              <Text style={styles.statLabel}>Points</Text>
            </View>
          </View>
          <View style={styles.streakRow}>
            <Text style={styles.streakText}>Streak: {currentStreak}  Best: {bestStreak}</Text>
            <Text style={styles.streakHint}>{streakHint(currentStreak)}</Text>
          </View>
          <TouchableOpacity style={styles.outlineButton} onPress={() => setEditing(true)} activeOpacity={0.7}>
            <Text style={styles.outlineButtonText}>Edit profile</Text>
          </TouchableOpacity>
        </View>
      )}
      <Text style={styles.sectionTitle}>My duck QR</Text>
      <Text style={styles.qrHint}>Print it. Share it. Get ducked.</Text>
      <View style={styles.qrWrap}>
        <QRCode value={qrValue} size={200} backgroundColor="#ffffff" color="#0A0A0A" />
      </View>
      <TouchableOpacity style={styles.button} onPress={handleShareQR} activeOpacity={0.7}>
        <Text style={styles.buttonText}>Share my QR</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.dataButton} onPress={handleDataDeletion} activeOpacity={0.7}>
        <Text style={styles.dataButtonText}>Data deletion</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.signOut} onPress={handleSignOut} activeOpacity={0.7}>
        <Text style={styles.signOutText}>Sign out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.bg },
  content: { padding: 20, paddingBottom: 48 },
  heading: { fontSize: 24, fontWeight: '900', marginBottom: 12, textAlign: 'center', color: theme.text },
  avatarPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: theme.accent,
    alignSelf: 'center',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarLetter: { fontSize: 40, fontWeight: 'bold', color: theme.bg },
  displayName: { fontSize: 20, fontWeight: '700', textAlign: 'center', marginBottom: 2, color: theme.text },
  rankTitle: { fontSize: 14, color: theme.accent, textAlign: 'center' },
  tagline: { fontSize: 13, color: theme.textMuted, textAlign: 'center', fontStyle: 'italic', marginTop: 2, marginBottom: 12 },
  badges: { fontSize: 12, color: theme.accent, textAlign: 'center', marginBottom: 12 },
  jeepCard: { backgroundColor: theme.cardAlt, borderRadius: 10, padding: 10, marginBottom: 12, alignItems: 'center' },
  jeepText: { fontSize: 13, color: theme.textSub, fontStyle: 'italic' },
  statsGrid: {
    flexDirection: 'row',
    backgroundColor: theme.card,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 8,
    marginBottom: 12,
  },
  statCell: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 20, fontWeight: 'bold', color: theme.accent },
  statLabel: { fontSize: 12, color: theme.textSub, marginTop: 2 },
  streakRow: {
    backgroundColor: theme.card,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    alignItems: 'center',
  },
  streakText: { fontSize: 14, color: theme.text, fontWeight: '600' },
  streakHint: { fontSize: 12, color: theme.streakOrange, marginTop: 4 },
  input: {
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    backgroundColor: theme.card,
    color: theme.text,
  },
  button: {
    backgroundColor: theme.accent,
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 8,
  },
  outlineButton: { padding: 14, alignItems: 'center', marginBottom: 12 },
  outlineButtonText: { color: theme.accent, fontWeight: '600' },
  buttonText: { color: theme.bg, fontWeight: '700' },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginTop: 20, marginBottom: 4, textAlign: 'center', color: theme.text },
  qrHint: { fontSize: 12, color: theme.textMuted, textAlign: 'center', marginBottom: 12, fontStyle: 'italic' },
  qrWrap: { alignItems: 'center', marginBottom: 16, backgroundColor: '#fff', borderRadius: 16, padding: 16, alignSelf: 'center' },
  dataButton: { marginTop: 24, padding: 12 },
  dataButtonText: { color: theme.textMuted, textAlign: 'center' },
  signOut: { marginTop: 8, padding: 12 },
  signOutText: { color: theme.danger, textAlign: 'center', fontWeight: '600' },
});
