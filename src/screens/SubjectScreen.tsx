import React, { useEffect, useState } from 'react';
import { Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { getForumSubject, listForumThreads } from '../services/forumService';
import type { ForumSubject, ForumThread } from '../types';
import { theme } from '../constants/theme';

export default function SubjectScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const subjectId = route.params.subjectId as string;
  const [subject, setSubject] = useState<ForumSubject | null>(null);
  const [threads, setThreads] = useState<ForumThread[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [s, t] = await Promise.all([getForumSubject(subjectId), listForumThreads(subjectId)]);
        if (!cancelled) {
          setSubject(s);
          setThreads(t);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [subjectId]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Text style={styles.title}>{subject ? subject.title : 'Subject'}</Text>
      {loading ? (
        <Text style={styles.loading}>Loading...</Text>
      ) : (
        <FlatList
          data={threads}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.row}
              onPress={() => navigation.navigate('Thread', { threadId: item.id })}
            >
              <Text style={styles.rowTitle}>{item.title}</Text>
            </TouchableOpacity>
          )}
          ListEmptyComponent={<Text style={styles.empty}>No conversations yet.</Text>}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.bg },
  title: { fontSize: 24, fontWeight: '900', marginBottom: 16, textAlign: 'center', color: theme.text },
  row: { padding: 16, backgroundColor: theme.card, borderBottomWidth: 1, borderBottomColor: theme.border },
  rowTitle: { fontSize: 17, fontWeight: '700', color: theme.text },
  empty: { textAlign: 'center', color: theme.textMuted, marginTop: 48, paddingHorizontal: 24, fontSize: 14 },
  loading: { textAlign: 'center', color: theme.textSub, marginTop: 48 },
});
