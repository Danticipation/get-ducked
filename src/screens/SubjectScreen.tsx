import React, { useEffect, useState } from 'react';
import { Text, StyleSheet, FlatList, TouchableOpacity, TextInput, View, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import { createForumThread, getForumSubject, listForumThreads } from '../services/forumService';
import type { ForumSubject, ForumThread } from '../types';
import { theme } from '../constants/theme';

export default function SubjectScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { user } = useAuth();
  const subjectId = route.params.subjectId as string;
  const [subject, setSubject] = useState<ForumSubject | null>(null);
  const [threads, setThreads] = useState<ForumThread[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [initialBody, setInitialBody] = useState('');
  const [creating, setCreating] = useState(false);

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

  const onCreate = async () => {
    if (!user || creating) return;
    setCreating(true);
    try {
      const thread = await createForumThread(user.uid, subjectId, title.trim(), initialBody.trim());
      setTitle('');
      setInitialBody('');
      setThreads(await listForumThreads(subjectId));
      navigation.navigate('Thread', { threadId: thread.id });
    } catch (e) {
      Alert.alert('Error', String(e));
    } finally {
      setCreating(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Text style={styles.title}>{subject ? subject.title : 'Subject'}</Text>
      <View style={styles.createBox}>
        <TextInput
          style={styles.input}
          value={title}
          onChangeText={setTitle}
          placeholder="New conversation title"
          placeholderTextColor={theme.textMuted}
        />
        <TextInput
          style={styles.input}
          value={initialBody}
          onChangeText={setInitialBody}
          placeholder="Initial message"
          placeholderTextColor={theme.textMuted}
        />
        <TouchableOpacity style={styles.createButton} onPress={onCreate} disabled={creating}>
          <Text style={styles.createButtonText}>{creating ? 'Creating...' : 'Start conversation'}</Text>
        </TouchableOpacity>
      </View>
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
  createBox: { paddingHorizontal: 16, marginBottom: 12 },
  input: { borderWidth: 1, borderColor: theme.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, color: theme.text, backgroundColor: theme.card, marginBottom: 8 },
  createButton: { backgroundColor: theme.accent, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 10, alignItems: 'center' },
  createButtonText: { color: theme.bg, fontWeight: '700' },
  row: { padding: 16, backgroundColor: theme.card, borderBottomWidth: 1, borderBottomColor: theme.border },
  rowTitle: { fontSize: 17, fontWeight: '700', color: theme.text },
  empty: { textAlign: 'center', color: theme.textMuted, marginTop: 48, paddingHorizontal: 24, fontSize: 14 },
  loading: { textAlign: 'center', color: theme.textSub, marginTop: 48 },
});
