import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import { getUserProfile, listMessageRecipients } from '../services/userService';
import { listDirectMessageMessages, listDirectMessageThreads, sendDirectMessage } from '../services/messageService';
import type { DirectMessage, DirectMessageThread, MessageRecipient } from '../types';
import { theme } from '../constants/theme';

export default function MessagesScreen() {
  const { user } = useAuth();
  const [threads, setThreads] = useState<DirectMessageThread[]>([]);
  const [nameMap, setNameMap] = useState<Record<string, string>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [composing, setComposing] = useState(false);
  const [recipients, setRecipients] = useState<MessageRecipient[]>([]);
  const [recipient, setRecipient] = useState<MessageRecipient | null>(null);

  const refreshThreads = async (uid: string) => {
    const data = await listDirectMessageThreads(uid);
    setThreads(data);
    const uids = Array.from(new Set(data.map((t) => (t.participantA === uid ? t.participantB : t.participantA)).filter(Boolean)));
    const names: Record<string, string> = {};
    await Promise.all(uids.map(async (u) => {
      const p = await getUserProfile(u);
      names[u] = p?.displayName || p?.username || 'Ducker';
    }));
    setNameMap(names);
  };

  useEffect(() => {
    let cancelled = false;
    if (!user) return;
    (async () => {
      try {
        const data = await listDirectMessageThreads(user.uid);
        if (cancelled) return;
        setThreads(data);
        const uids = Array.from(new Set(data.map((t) => (t.participantA === user.uid ? t.participantB : t.participantA)).filter(Boolean)));
        const names: Record<string, string> = {};
        await Promise.all(uids.map(async (u) => {
          const p = await getUserProfile(u);
          names[u] = p?.displayName || p?.username || 'Ducker';
        }));
        if (!cancelled) setNameMap(names);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (!selectedId || !user) return;
    let cancelled = false;
    (async () => {
      try {
        const data = await listDirectMessageMessages(selectedId, user.uid);
        if (!cancelled) setMessages(data);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedId, user]);

  useEffect(() => {
    if (!composing || !user) return;
    let cancelled = false;
    (async () => {
      const profiles = await listMessageRecipients();
      if (!cancelled) {
        setRecipients(profiles.filter((p) => p.uid !== user.uid));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [composing, user]);

  if (!user) {
    return null;
  }

  const selectedThread = threads.find((t) => t.id === selectedId) ?? null;

  const otherUid = selectedThread
    ? selectedThread.participantA === user.uid
      ? selectedThread.participantB
      : selectedThread.participantA
    : recipient?.uid ?? null;

  const onSend = async () => {
    const body = draft.trim();
    if (!body || !otherUid) return;
    try {
      const sent = await sendDirectMessage(user.uid, otherUid, body);
      setDraft('');
      if (composing) {
        setSelectedId(sent.threadId);
        await refreshThreads(user.uid);
        setComposing(false);
        setRecipient(null);
      }
      setMessages(await listDirectMessageMessages(sent.threadId, user.uid));
    } catch (e) {
      Alert.alert('Error', String(e));
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Text style={styles.title}>Messages</Text>
      {loading ? (
        <Text style={styles.loading}>Loading...</Text>
      ) : selectedThread || (composing && recipient) ? (
        <>
          <FlatList
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <View style={styles.messageRow}>
                <Text style={styles.messageFrom}>{item.fromUid === user.uid ? 'You' : nameMap[item.fromUid] || recipient?.displayName || recipient?.username || 'Ducker'}</Text>
                <Text style={styles.messageBody}>{item.body}</Text>
              </View>
            )}
            ListEmptyComponent={<Text style={styles.empty}>No messages yet.</Text>}
            ListFooterComponent={
              <View style={styles.replyBox}>
                <TextInput
                  style={styles.replyInput}
                  value={draft}
                  onChangeText={setDraft}
                  placeholder="Write a message..."
                  placeholderTextColor={theme.textMuted}
                />
                <TouchableOpacity style={styles.replyButton} onPress={onSend}>
                  <Text style={styles.replyButtonText}>Send</Text>
                </TouchableOpacity>
              </View>
            }
          />
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => {
              setSelectedId(null);
              setComposing(false);
              setRecipient(null);
              setMessages([]);
              setDraft('');
            }}
          >
            <Text style={styles.backButtonText}>Back to threads</Text>
          </TouchableOpacity>
        </>
      ) : composing ? (
        <FlatList
          data={recipients}
          keyExtractor={(item) => item.uid}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.row}
              onPress={() => {
                const [participantA, participantB] = [user.uid, item.uid].sort();
                const existingId = `${participantA}_${participantB}`;
                if (threads.some((t) => t.id === existingId)) {
                  setComposing(false);
                  setRecipient(null);
                  setSelectedId(existingId);
                  return;
                }
                setRecipient(item);
                setMessages([]);
              }}
            >
              <Text style={styles.rowTitle}>{item.displayName || item.username || 'Ducker'}</Text>
            </TouchableOpacity>
          )}
          ListHeaderComponent={
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => setComposing(false)}
            >
              <Text style={styles.backButtonText}>Cancel</Text>
            </TouchableOpacity>
          }
          ListEmptyComponent={<Text style={styles.empty}>No other users yet.</Text>}
        />
      ) : (
        <FlatList
          data={threads}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => {
            const other = item.participantA === user.uid ? item.participantB : item.participantA;
            return (
              <TouchableOpacity
                style={styles.row}
                onPress={() => setSelectedId(item.id)}
              >
                <Text style={styles.rowTitle}>{nameMap[other] || 'Ducker'}</Text>
              </TouchableOpacity>
            );
          }}
          ListHeaderComponent={
            <TouchableOpacity
              style={styles.newButton}
              onPress={() => {
                setComposing(true);
                setRecipient(null);
                setMessages([]);
              }}
            >
              <Text style={styles.newButtonText}>New message</Text>
            </TouchableOpacity>
          }
          ListEmptyComponent={<Text style={styles.empty}>No direct messages yet.</Text>}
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
  loading: { textAlign: 'center', color: theme.textSub, marginTop: 48 },
  messageRow: { padding: 16, backgroundColor: theme.card, borderBottomWidth: 1, borderBottomColor: theme.border },
  messageFrom: { fontSize: 12, fontWeight: '700', color: theme.textSub },
  messageBody: { fontSize: 15, color: theme.text, marginTop: 4 },
  empty: { textAlign: 'center', color: theme.textMuted, marginTop: 48, paddingHorizontal: 24, fontSize: 14 },
  replyBox: { flexDirection: 'row', padding: 12, backgroundColor: theme.card, borderTopWidth: 1, borderTopColor: theme.border },
  replyInput: { flex: 1, borderWidth: 1, borderColor: theme.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, color: theme.text, marginRight: 8 },
  replyButton: { backgroundColor: theme.accent, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 10 },
  replyButtonText: { color: theme.bg, fontWeight: '700' },
  backButton: { padding: 14, alignItems: 'center', borderTopWidth: 1, borderTopColor: theme.border },
  backButtonText: { color: theme.accent, fontSize: 14 },
  newButton: { backgroundColor: theme.accent, marginHorizontal: 16, marginBottom: 12, borderRadius: 8, paddingVertical: 10, alignItems: 'center' },
  newButtonText: { color: theme.bg, fontWeight: '700' },
});
