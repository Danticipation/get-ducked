import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import { getRecentDucks, RecentDuckEntry } from '../services/duckService';
import { feedLine, taglineForRank } from '../utils/storyMessages';
import { theme } from '../constants/theme';
import { DUCK_IMAGES } from '../constants/ducks';

function formatTimeAgo(ms: number): string {
  if (!ms) return '';
  const diff = Date.now() - ms;
  if (diff < 60 * 1000) return 'just now';
  if (diff < 60 * 60 * 1000) return Math.floor(diff / 60000) + 'm ago';
  if (diff < 24 * 60 * 60 * 1000) return Math.floor(diff / 3600000) + 'h ago';
  return Math.floor(diff / (24 * 3600000)) + 'd ago';
}

function getRevengeTarget(recent: RecentDuckEntry[], currentUid?: string): RecentDuckEntry | null {
  const seen = new Set<string>();
  for (const entry of recent) {
    if (!entry.otherUid || entry.otherUid === currentUid || seen.has(entry.otherUid)) continue;
    seen.add(entry.otherUid);
    if (entry.direction === 'received') {
      return entry;
    }
  }
  return null;
}

export default function HomeScreen({ onScanPress }: { onScanPress: () => void }) {
  const { user, profile } = useAuth();
  const navigation = useNavigation<any>();
  const streak = profile?.currentStreak ?? 0;
  const ducked = profile?.totalDucksReceived ?? 0;
  const given = profile?.totalDucksGiven ?? 0;
  const tagline = taglineForRank(profile?.rankTitle, streak);

  const [recent, setRecent] = useState<RecentDuckEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const revengeTarget = getRevengeTarget(recent, user?.uid);
  const displayRecent = recent.filter((e, i, arr) => {
    if (e.otherUid === user?.uid && e.direction === 'received') return false;
    return arr.findIndex((x) => x.eventId === e.eventId && x.direction === e.direction) === i;
  });

  const loadRecent = useCallback(() => {
    if (!user) return;
    getRecentDucks(user.uid, 10)
      .then((data) => setRecent(data))
      .catch(() => setRecent([]))
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }, [user]);

  useEffect(() => {
    loadRecent();
  }, [loadRecent, profile?.totalDucksGiven, profile?.totalDucksReceived]);

  const onRefresh = () => {
    setRefreshing(true);
    loadRecent();
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.accent} />}
      >
        <Text style={styles.title}>Duck U</Text>
        <Text style={styles.tagline}>{tagline}</Text>

        <View style={styles.statsCard}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{streak}</Text>
            <Text style={styles.statLabel} numberOfLines={1} adjustsFontSizeToFit>Streak</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{given}</Text>
            <Text style={styles.statLabel} numberOfLines={1} adjustsFontSizeToFit>Ducked</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{ducked}</Text>
            <Text style={styles.statLabel} numberOfLines={1} adjustsFontSizeToFit>Got ducked</Text>
          </View>
        </View>

        {revengeTarget ? (
          <TouchableOpacity style={styles.revengeCard} onPress={onScanPress} activeOpacity={0.8}>
            <Image
              source={
                revengeTarget.duckType && DUCK_IMAGES[revengeTarget.duckType]
                  ? DUCK_IMAGES[revengeTarget.duckType]
                  : DUCK_IMAGES.classic
              }
              style={styles.revengeDuck}
              resizeMode="contain"
            />
            <View style={styles.revengeTextWrap}>
              <Text style={styles.revengeBadge}>REVENGE READY · 2X PTS</Text>
              <Text style={styles.revengeTitle} numberOfLines={1}>
                {revengeTarget.otherDisplayName} ducked you {formatTimeAgo(revengeTarget.timestampMs)}
              </Text>
              <Text style={styles.revengeSub}>Tap to hunt &amp; scan them back</Text>
            </View>
          </TouchableOpacity>
        ) : null}

        <TouchableOpacity style={styles.scanButton} onPress={onScanPress} activeOpacity={0.7}>
          <Text style={styles.scanButtonText}>Scan a duck</Text>
        </TouchableOpacity>

        <Text style={styles.sectionTitle}>Recent Ducks</Text>

        {loading ? null : displayRecent.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No ducks yet.</Text>
            <Text style={styles.emptyBody}>
              Print your QR from the Profile tab, slap it on your Jeep, and go find someone to duck.
            </Text>
          </View>
        ) : (
          <View style={styles.feed}>
            {displayRecent.map((e, index) => {
              const duckImg = e.duckType && DUCK_IMAGES[e.duckType] ? DUCK_IMAGES[e.duckType] : DUCK_IMAGES.classic;
              const isSelfDuck = e.otherUid === user?.uid;
              const tappable = !!e.otherUid && !isSelfDuck;
              return (
                <TouchableOpacity
                  key={`${e.eventId}_${e.direction}_${index}`}
                  style={styles.feedRow}
                  disabled={!tappable}
                  activeOpacity={0.7}
                  onPress={() =>
                    navigation.navigate('UserProfile', { uid: e.otherUid, displayName: e.otherDisplayName })
                  }
                >
                  <Image source={duckImg} style={styles.feedDuck} resizeMode="contain" />
                  <View style={styles.feedMiddle}>
                    <Text style={styles.feedText}>
                      {isSelfDuck
                        ? 'You ducked yourself. Shame.'
                        : feedLine({
                            direction: e.direction,
                            otherName: e.otherDisplayName,
                            isRevenge: e.isRevenge,
                            timestampMs: e.timestampMs,
                          })}
                    </Text>
                    <Text style={styles.feedTime}>{formatTimeAgo(e.timestampMs)}</Text>
                  </View>
                  {e.pointsAwarded != null ? (
                    <Text style={[styles.feedPoints, e.pointsAwarded < 0 ? styles.feedPointsNeg : null]}>
                      {e.pointsAwarded >= 0 ? '+' : ''}{e.pointsAwarded}
                    </Text>
                  ) : null}
                  {tappable ? <Text style={styles.feedChevron}>›</Text> : null}
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: theme.bg },
  container: { flex: 1, backgroundColor: theme.bg },
  content: { padding: 20, paddingBottom: 48 },
  title: { fontSize: 28, fontWeight: '900', textAlign: 'center', color: theme.accent },
  tagline: { fontSize: 14, textAlign: 'center', color: theme.textSub, marginBottom: 20, fontStyle: 'italic' },
  statsCard: {
    flexDirection: 'row',
    backgroundColor: theme.card,
    paddingVertical: 16,
    paddingHorizontal: 8,
    borderRadius: 12,
    marginBottom: 20,
  },
  statItem: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
  statValue: { fontSize: 22, fontWeight: 'bold', color: theme.accent },
  statLabel: { fontSize: 12, color: theme.textSub, marginTop: 2, textAlign: 'center' },
  revengeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.card,
    borderWidth: 1.5,
    borderColor: theme.accent,
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  revengeDuck: { width: 44, height: 44, marginRight: 12 },
  revengeTextWrap: { flex: 1 },
  revengeBadge: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.accent,
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  revengeTitle: { fontSize: 15, fontWeight: '700', color: theme.text },
  revengeSub: { fontSize: 12, color: theme.textSub, marginTop: 2 },
  scanButton: {
    backgroundColor: theme.accent,
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 24,
  },
  scanButtonText: { fontSize: 20, fontWeight: 'bold', color: theme.bg },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12, color: theme.text },
  emptyCard: { backgroundColor: theme.card, padding: 20, borderRadius: 12 },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: theme.text, marginBottom: 6 },
  emptyBody: { fontSize: 14, color: theme.textSub, lineHeight: 20 },
  feed: { backgroundColor: theme.card, borderRadius: 12, overflow: 'hidden' },
  feedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.border,
  },
  feedDuck: { width: 36, height: 36, marginRight: 8 },
  feedMiddle: { flex: 1, paddingRight: 8 },
  feedText: { fontSize: 13, color: theme.text },
  feedTime: { fontSize: 11, color: theme.textMuted, marginTop: 2 },
  feedPoints: { fontSize: 13, fontWeight: '700', color: theme.success },
  feedChevron: { fontSize: 20, color: theme.textMuted, marginLeft: 8 },
  feedPointsNeg: { color: theme.danger },
});