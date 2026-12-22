import React, { useCallback, useState } from 'react';
import { Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, TextInput, View, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import { countVisibleForumThreadsBySubject, createForumSubject, listForumSubjects } from '../services/forumService';
import type { ForumSubject } from '../types';
import { theme } from '../constants/theme';

type SubjectRow = ForumSubject & { conversationCount: number };

export default function ForumScreen() {
  const navigation = useNavigation<any>();
  const { user } = useAuth();
  const [subjects, setSubjects] = useState<SubjectRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);

  const loadSubjects = useCallback(async (isCancelled?: () => boolean) => {
    const [data, counts] = await Promise.all([
      listForumSubjects(),
      countVisibleForumThreadsBySubject(),
    ]);
    const rows = data.map((subject) => ({
      ...subject,
      conversationCount: counts[subject.id] ?? 0,
    }));
    if (!isCancelled || !isCancelled()) setSubjects(rows);
  }, []);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        try {
          await loadSubjects(() => cancelled);
        } finally {
          if (!cancelled) setLoading(false);
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [loadSubjects])
  );

  const onCreate = async () => {
    if (!user || creating) return;
    setCreating(true);
    try {
      await createForumSubject(user.uid, title.trim(), description.trim() || undefined);
      setTitle('');
      setDescription('');
      await loadSubjects();
    } catch (e) {
      Alert.alert('Error', String(e));
    } finally {
      setCreating(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Text style={styles.title}>Forum</Text>
      <View style={styles.createBox}>
        <TextInput
          style={styles.input}
          value={title}
          onChangeText={setTitle}
          placeholder="New subject title"
          placeholderTextColor={theme.textMuted}
        />
        <TextInput
          style={styles.input}
          value={description}
          onChangeText={setDescription}
          placeholder="Description (optional)"
          placeholderTextColor={theme.textMuted}
        />
        <TouchableOpacity style={styles.createButton} onPress={onCreate} disabled={creating}>
          <Text style={styles.createButtonText}>{creating ? 'Creating...' : 'Create subject'}</Text>
        </TouchableOpacity>
      </View>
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
              <Text style={styles.rowCount}>
                {item.conversationCount} conversation{item.conversationCount === 1 ? '' : 's'}
              </Text>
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
  createBox: { paddingHorizontal: 16, marginBottom: 12 },
  input: { borderWidth: 1, borderColor: theme.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, color: theme.text, backgroundColor: theme.card, marginBottom: 8 },
  createButton: { backgroundColor: theme.accent, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 10, alignItems: 'center' },
  createButtonText: { color: theme.bg, fontWeight: '700' },
  row: { padding: 16, backgroundColor: theme.card, borderBottomWidth: 1, borderBottomColor: theme.border },
  rowTitle: { fontSize: 17, fontWeight: '700', color: theme.text },
  rowSub: { fontSize: 13, color: theme.textSub, marginTop: 4 },
  rowCount: { fontSize: 12, color: theme.textMuted, marginTop: 4 },
  empty: { textAlign: 'center', color: theme.textMuted, marginTop: 48, paddingHorizontal: 24, fontSize: 14 },
  loader: { marginTop: 24 },
});
