import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getAllTimeLeaderboard, getWeeklyLeaderboard } from '../services/userService';
import type { UserProfile } from '../types';
import { theme } from '../constants/theme';

type Tab = 'weekly' | 'alltime';

export default function LeaderboardScreen() {
  const [tab, setTab] = useState<Tab>('weekly');
  const [weekly, setWeekly] = useState<{ userId: string; username?: string; displayName?: string; score: number; rank: number }[]>([]);
  const [allTime, setAllTime] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (tab === 'weekly') {
          const data = await getWeeklyLeaderboard(50);
          if (!cancelled) setWeekly(data);
        } else {
          const data = await getAllTimeLeaderboard(50);
          if (!cancelled) setAllTime(data);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tab]);

  const rankLabel = (rank: number): string => {
    if (rank === 1) return '#1';
    if (rank === 2) return '#2';
    if (rank === 3) return '#3';
    return '#' + rank;
  };

  const emptyMessage = tab === 'weekly'
    ? 'No quacks this week yet. Be the first to duck someone!'
    : 'No ducks yet. Get out there and start the chaos!';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Text style={styles.title}>Leaderboard</Text>
      <View style={styles.tabs}>
        <TouchableOpacity
          onPress={() => {
            if (tab === 'weekly') return;
            setLoading(true);
            setTab('weekly');
          }}
          activeOpacity={0.7}
        >
          <Text style={[styles.tab, tab === 'weekly' ? styles.tabActive : null]}>Weekly</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => {
            if (tab === 'alltime') return;
            setLoading(true);
            setTab('alltime');
          }}
          activeOpacity={0.7}
        >
          <Text style={[styles.tab, tab === 'alltime' ? styles.tabActive : null]}>All-time</Text>
        </TouchableOpacity>
      </View>
      {loading ? (
        <ActivityIndicator style={styles.loader} color={theme.accent} />
      ) : tab === 'weekly' ? (
        <FlatList
          data={weekly}
          keyExtractor={(item) => item.userId}
          renderItem={({ item, index }) => (
            <View style={styles.row}>
              <Text style={[styles.rank, index < 3 ? styles.rankTop : null]}>{rankLabel(index + 1)}</Text>
              <Text style={styles.name}>{item.displayName || item.username || 'Ducker'}</Text>
              <Text style={styles.score}>{item.score} pts</Text>
            </View>
          )}
          ListEmptyComponent={<Text style={styles.empty}>{emptyMessage}</Text>}
        />
      ) : (
        <FlatList
          data={allTime}
          keyExtractor={(item) => item.uid}
          renderItem={({ item, index }) => (
            <View style={styles.row}>
              <Text style={[styles.rank, index < 3 ? styles.rankTop : null]}>{rankLabel(index + 1)}</Text>
              <Text style={styles.name}>{item.displayName || item.username}</Text>
              <Text style={styles.score}>{item.totalPoints ?? 0} pts</Text>
            </View>
          )}
          ListEmptyComponent={<Text style={styles.empty}>{emptyMessage}</Text>}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: theme.bg },
  title: { fontSize: 24, fontWeight: '900', marginBottom: 16, textAlign: 'center', color: theme.text },
  tabs: { flexDirection: 'row', gap: 16, marginBottom: 16, justifyContent: 'center' },
  tab: { fontSize: 16, color: theme.textMuted },
  tabActive: { fontWeight: 'bold', color: theme.accent },
  loader: { marginTop: 24 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
    backgroundColor: theme.card,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  rank: { width: 40, fontSize: 16, color: theme.textSub },
  rankTop: { color: theme.accent, fontWeight: 'bold' },
  name: { flex: 1, fontSize: 16, color: theme.text },
  score: { fontSize: 16, fontWeight: '600', color: theme.accent },
  empty: { textAlign: 'center', color: theme.textMuted, marginTop: 48, paddingHorizontal: 24, fontSize: 14 },
});