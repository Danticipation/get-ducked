import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import { getUserProfile } from '../services/userService';
import { taglineForRank } from '../utils/storyMessages';
import { theme } from '../constants/theme';
import type { UserProfile } from '../types';

export default function UserProfileScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { user } = useAuth();
  const uid = route.params?.uid as string | undefined;
  const fallbackName = (route.params?.displayName as string | undefined) || 'Ducker';

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(!!uid);

  useEffect(() => {
    if (!uid) return;
    let cancelled = false;
    getUserProfile(uid)
      .then((p) => {
        if (!cancelled) setProfile(p);
      })
      .catch(() => {
        if (!cancelled) setProfile(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [uid]);

  const isSelf = !!user && uid === user.uid;

  if (loading && uid) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.accent} />
        </View>
      </SafeAreaView>
    );
  }

  if (!uid || !profile) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()} activeOpacity={0.7}>
            <Text style={styles.backButtonText}>Back</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.center}>
          <Text style={styles.emptyTitle}>Ducker not found</Text>
          <Text style={styles.emptyBody}>This profile is no longer available.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const displayName = profile.displayName || profile.username || fallbackName;
  const igHandle = profile.instagramHandle?.replace(/^@/, '');
  const jeepBits = [profile.jeepYear, profile.jeepColor, profile.jeepModel].filter(Boolean).join(' · ');

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()} activeOpacity={0.7}>
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>Profile</Text>
        <View style={styles.headerSpacer} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.identity}>
          {profile.avatarUrl ? (
            <Image source={{ uri: profile.avatarUrl }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarFallback]}>
              <Text style={styles.avatarInitial}>{displayName.charAt(0).toUpperCase()}</Text>
            </View>
          )}
          <Text style={styles.displayName}>{displayName}</Text>
          <Text style={styles.username}>@{profile.username}</Text>
          <Text style={styles.tagline}>{taglineForRank(profile.rankTitle, profile.currentStreak)}</Text>
          {profile.rankTitle ? <Text style={styles.rankBadge}>{profile.rankTitle}</Text> : null}
        </View>

        <View style={styles.statsCard}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{profile.totalPoints ?? 0}</Text>
            <Text style={styles.statLabel}>Points</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{profile.totalDucksGiven ?? 0}</Text>
            <Text style={styles.statLabel}>Ducked</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{profile.totalDucksReceived ?? 0}</Text>
            <Text style={styles.statLabel}>Got ducked</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{profile.bestStreak ?? 0}</Text>
            <Text style={styles.statLabel}>Best streak</Text>
          </View>
        </View>

        {profile.rigPhotoUrl ? (
          <Image source={{ uri: profile.rigPhotoUrl }} style={styles.rigPhoto} resizeMode="cover" />
        ) : null}

        {(profile.jeepNickname || jeepBits || profile.mods) ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Rig</Text>
            {profile.jeepNickname ? <Text style={styles.rigNickname}>{profile.jeepNickname}</Text> : null}
            {jeepBits ? <Text style={styles.cardText}>{jeepBits}</Text> : null}
            {profile.mods ? <Text style={styles.cardText}>{profile.mods}</Text> : null}
          </View>
        ) : null}

        {igHandle ? (
          <TouchableOpacity
            style={styles.card}
            onPress={() => Linking.openURL(`https://instagram.com/${igHandle}`)}
            activeOpacity={0.7}
          >
            <Text style={styles.cardTitle}>Instagram</Text>
            <Text style={styles.linkText}>@{igHandle}</Text>
          </TouchableOpacity>
        ) : null}

        {isSelf ? null : (
          <View style={styles.scanHint}>
            <Text style={styles.scanHintText}>
              Find their Jeep and scan its duck QR code to duck them.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.bg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  backButton: { minWidth: 64 },
  backButtonText: { color: theme.accent, fontWeight: '700', fontSize: 15 },
  headerTitle: { flex: 1, textAlign: 'center', color: theme.text, fontWeight: '800', fontSize: 16 },
  headerSpacer: { minWidth: 64 },
  content: { padding: 20, paddingBottom: 48 },
  identity: { alignItems: 'center', marginBottom: 20 },
  avatar: { width: 88, height: 88, borderRadius: 44, backgroundColor: theme.cardAlt, marginBottom: 10 },
  avatarFallback: { alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { color: theme.accent, fontSize: 34, fontWeight: '900' },
  displayName: { color: theme.text, fontSize: 24, fontWeight: '900', textAlign: 'center' },
  username: { color: theme.textSub, fontSize: 14, marginTop: 2 },
  tagline: { color: theme.textSub, fontSize: 13, fontStyle: 'italic', marginTop: 8, textAlign: 'center' },
  rankBadge: {
    color: theme.accent,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginTop: 8,
  },
  statsCard: {
    flexDirection: 'row',
    backgroundColor: theme.card,
    paddingVertical: 16,
    paddingHorizontal: 8,
    borderRadius: 12,
    marginBottom: 16,
  },
  statItem: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
  statValue: { fontSize: 20, fontWeight: 'bold', color: theme.accent },
  statLabel: { fontSize: 11, color: theme.textSub, marginTop: 2, textAlign: 'center' },
  rigPhoto: { width: '100%', height: 180, borderRadius: 12, marginBottom: 16, backgroundColor: theme.cardAlt },
  card: {
    backgroundColor: theme.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  cardTitle: {
    color: theme.accent,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  rigNickname: { color: theme.text, fontSize: 16, fontWeight: '700', marginBottom: 2 },
  cardText: { color: theme.text, fontSize: 14, lineHeight: 20 },
  linkText: { color: theme.accent, fontSize: 14, fontWeight: '600' },
  scanHint: {
    backgroundColor: theme.card,
    borderRadius: 12,
    padding: 14,
    marginTop: 8,
  },
  scanHintText: { color: theme.textSub, fontSize: 13, textAlign: 'center' },
  emptyTitle: { color: theme.text, fontSize: 18, fontWeight: '700', marginBottom: 6 },
  emptyBody: { color: theme.textSub, fontSize: 14, textAlign: 'center' },
});
