import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import { addForumPost, flagForumContent, getForumThread, listForumPosts } from '../services/forumService';
import type { ForumPost, ForumThread } from '../types';
import { theme } from '../constants/theme';

export default function ThreadScreen() {
  const route = useRoute<any>();
  const threadId = route.params.threadId as string;
  const { user } = useAuth();
  const [thread, setThread] = useState<ForumThread | null>(null);
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [t, p] = await Promise.all([getForumThread(threadId), listForumPosts(threadId)]);
        if (!cancelled) {
          setThread(t);
          setPosts(p);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [threadId]);

  if (!user) {
    return null;
  }

  const onSend = async () => {
    const body = draft.trim();
    if (!body) return;
    try {
      await addForumPost(user.uid, threadId, body);
      setDraft('');
      setPosts(await listForumPosts(threadId));
    } catch (e) {
      Alert.alert('Error', String(e));
    }
  };

  const onFlagPost = async (post: ForumPost) => {
    try {
      await flagForumContent(user.uid, 'post', post.id);
      Alert.alert('Flagged', 'The post was flagged.');
    } catch (e) {
      Alert.alert('Cannot flag', String(e));
    }
  };

  const onFlagThread = async () => {
    if (!thread) return;
    try {
      await flagForumContent(user.uid, 'thread', thread.id);
      Alert.alert('Flagged', 'The thread was flagged.');
    } catch (e) {
      Alert.alert('Cannot flag', String(e));
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Text style={styles.title}>{thread ? thread.title : 'Thread'}</Text>
      {loading ? (
        <Text style={styles.loading}>Loading...</Text>
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.post}>
              <View style={styles.postRow}>
                <Text style={styles.postAuthor}>{item.authorUid === user.uid ? 'You' : 'Ducker'}</Text>
                <TouchableOpacity onPress={() => onFlagPost(item)}>
                  <Text style={styles.flagButton}>Flag</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.postBody}>{item.body}</Text>
            </View>
          )}
          ListEmptyComponent={<Text style={styles.empty}>No posts yet.</Text>}
          ListFooterComponent={
            <View style={styles.replyBox}>
              <TextInput
                style={styles.replyInput}
                value={draft}
                onChangeText={setDraft}
                placeholder="Write a reply..."
                placeholderTextColor={theme.textMuted}
              />
              <TouchableOpacity style={styles.replyButton} onPress={onSend}>
                <Text style={styles.replyButtonText}>Reply</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}
      {thread ? (
        <TouchableOpacity style={styles.threadFlagButton} onPress={onFlagThread}>
          <Text style={styles.threadFlagButtonText}>Flag thread</Text>
        </TouchableOpacity>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.bg },
  title: { fontSize: 24, fontWeight: '900', marginBottom: 16, textAlign: 'center', color: theme.text },
  loading: { textAlign: 'center', color: theme.textSub, marginTop: 48 },
  post: { padding: 16, backgroundColor: theme.card, borderBottomWidth: 1, borderBottomColor: theme.border },
  postRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  postAuthor: { fontSize: 13, fontWeight: '700', color: theme.textSub },
  flagButton: { fontSize: 13, color: theme.accent },
  postBody: { fontSize: 15, color: theme.text, marginTop: 6 },
  empty: { textAlign: 'center', color: theme.textMuted, marginTop: 48, paddingHorizontal: 24, fontSize: 14 },
  replyBox: { flexDirection: 'row', padding: 12, backgroundColor: theme.card, borderTopWidth: 1, borderTopColor: theme.border },
  replyInput: { flex: 1, borderWidth: 1, borderColor: theme.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, color: theme.text, marginRight: 8 },
  replyButton: { backgroundColor: theme.accent, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 10 },
  replyButtonText: { color: theme.bg, fontWeight: '700' },
  threadFlagButton: { backgroundColor: theme.card, padding: 14, alignItems: 'center', borderTopWidth: 1, borderTopColor: theme.border },
  threadFlagButtonText: { color: theme.accent, fontSize: 14 },
});
