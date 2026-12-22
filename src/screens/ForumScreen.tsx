import React, { useEffect, useState } from 'react';
import { Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { listForumSubjects } from '../services/forumService';
import type { ForumSubject } from '../types';
import { theme } from '../constants/theme';

export default function ForumScreen() {
  const navigation = useNavigation<any>();
  const [subjects, setSubjects] = useState<ForumSubject[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await listForumSubjects();
        if (!cancelled) setSubjects(data);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Text style={styles.title}>Forum</Text>
      {loading ? (
        <ActivityIndicator style={styles.loader} color={theme.accent} />
      ) : (
        <FlatList
          data={subjects}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.row}
              onPress={() => navigation.navigate('Subject', { subjectId: item.id })}
            >
              <Text style={styles.rowTitle}>{item.title}</Text>
              <Text style={styles.rowSub}>{item.description || 'No description'}</Text>
            </TouchableOpacity>
          )}
          ListEmptyComponent={<Text style={styles.empty}>No subjects yet.</Text>}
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
  rowSub: { fontSize: 13, color: theme.textSub, marginTop: 4 },
  empty: { textAlign: 'center', color: theme.textMuted, marginTop: 48, paddingHorizontal: 24, fontSize: 14 },
  loader: { marginTop: 24 },
});
