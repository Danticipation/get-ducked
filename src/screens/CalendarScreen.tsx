import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import { canPostCalendarEvent, createCalendarEvent, listCalendarEvents } from '../services/calendarService';
import type { CalendarEvent, CalendarEventType } from '../types';
import { theme } from '../constants/theme';

const TYPE_OPTIONS: { key: CalendarEventType; label: string }[] = [
  { key: 'trail_ride', label: 'Trail ride' },
  { key: 'meet_up', label: 'Meet up' },
  { key: 'charity', label: 'Charity' },
  { key: 'bbq', label: 'BBQ' },
  { key: 'other', label: 'Other' },
];

function formatDateTime(ms: number): string {
  const d = new Date(ms);
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function parseDateInput(value: string): number | null {
  const t = Date.parse(value.trim());
  return Number.isNaN(t) ? null : t;
}

export default function CalendarScreen() {
  const { user, profile } = useAuth();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [startsAtText, setStartsAtText] = useState('');
  const [eventType, setEventType] = useState<CalendarEventType>('meet_up');

  const canPost = useMemo(() => canPostCalendarEvent(profile), [profile]);

  const load = useCallback(async () => {
    try {
      const data = await listCalendarEvents();
      setEvents(data);
    } catch (e) {
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async () => {
    if (!user) return;
    const startsAt = parseDateInput(startsAtText);
    if (!title.trim()) {
      Alert.alert('Missing title', 'Add an event title.');
      return;
    }
    if (!startsAt) {
      Alert.alert('Bad date', 'Use a date like 2026-12-25 10:00 AM.');
      return;
    }
    setSaving(true);
    try {
      await createCalendarEvent(user.uid, {
        title,
        description,
        location,
        eventType,
        startsAt,
      });
      setTitle('');
      setDescription('');
      setLocation('');
      setStartsAtText('');
      setEventType('meet_up');
      setShowForm(false);
      await load();
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Could not save event.';
      Alert.alert('Could not post', msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Calendar</Text>
        <Text style={styles.subtitle}>Trail rides, meet ups, and good times.</Text>

        {canPost ? (
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => setShowForm((v) => !v)}
            activeOpacity={0.7}
          >
            <Text style={styles.addButtonText}>{showForm ? 'Close form' : 'Post an event'}</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.notice}>
            <Text style={styles.noticeText}>
              Only verified, premium, or approved members can post events.
            </Text>
          </View>
        )}

        {showForm && canPost ? (
          <View style={styles.form}>
            <TextInput
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              placeholder="Event title"
              placeholderTextColor={theme.textMuted}
            />
            <TextInput
              style={styles.input}
              value={location}
              onChangeText={setLocation}
              placeholder="Location (optional)"
              placeholderTextColor={theme.textMuted}
            />
            <TextInput
              style={styles.input}
              value={startsAtText}
              onChangeText={setStartsAtText}
              placeholder="Date and time (2026-12-25 10:00 AM)"
              placeholderTextColor={theme.textMuted}
            />
            <TextInput
              style={[styles.input, styles.multiline]}
              value={description}
              onChangeText={setDescription}
              placeholder="Details (optional)"
              placeholderTextColor={theme.textMuted}
              multiline
            />
            <View style={styles.typeRow}>
              {TYPE_OPTIONS.map((opt) => (
                <TouchableOpacity
                  key={opt.key}
                  style={[styles.typeChip, eventType === opt.key ? styles.typeChipActive : null]}
                  onPress={() => setEventType(opt.key)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.typeChipText, eventType === opt.key ? styles.typeChipTextActive : null]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity style={styles.saveButton} onPress={handleCreate} disabled={saving} activeOpacity={0.7}>
              <Text style={styles.saveButtonText}>{saving ? 'Saving...' : 'Save event'}</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        <Text style={styles.sectionTitle}>Upcoming</Text>
        {loading ? (
          <ActivityIndicator color={theme.accent} style={{ marginTop: 20 }} />
        ) : events.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No events yet.</Text>
          </View>
        ) : (
          events.map((event) => (
            <View key={event.id} style={styles.card}>
              <Text style={styles.eventType}>{TYPE_OPTIONS.find((t) => t.key === event.eventType)?.label ?? 'Event'}</Text>
              <Text style={styles.eventTitle}>{event.title}</Text>
              <Text style={styles.eventMeta}>{formatDateTime(event.startsAt)}</Text>
              {event.location ? <Text style={styles.eventMeta}>{event.location}</Text> : null}
              {event.description ? <Text style={styles.eventBody}>{event.description}</Text> : null}
              <Text style={styles.eventBy}>Posted by {event.createdByName || 'Duck U member'}</Text>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.bg },
  content: { padding: 16, paddingBottom: 40 },
  title: { fontSize: 28, fontWeight: '900', color: theme.text, textAlign: 'center' },
  subtitle: { fontSize: 13, color: theme.textSub, textAlign: 'center', marginBottom: 16 },
  addButton: { backgroundColor: theme.accent, padding: 14, borderRadius: 10, alignItems: 'center', marginBottom: 12 },
  addButtonText: { color: theme.bg, fontWeight: '700' },
  notice: { backgroundColor: theme.card, borderRadius: 10, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: theme.border },
  noticeText: { color: theme.textSub, fontSize: 13, textAlign: 'center' },
  form: { backgroundColor: theme.card, borderRadius: 12, padding: 14, marginBottom: 16, gap: 10 },
  input: { backgroundColor: theme.cardAlt, borderRadius: 10, padding: 12, color: theme.text, borderWidth: 1, borderColor: theme.border },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  typeChip: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 999, backgroundColor: theme.cardAlt, borderWidth: 1, borderColor: theme.border },
  typeChipActive: { backgroundColor: theme.accent, borderColor: theme.accent },
  typeChipText: { color: theme.textSub, fontSize: 12, fontWeight: '600' },
  typeChipTextActive: { color: theme.bg },
  saveButton: { backgroundColor: theme.accent, padding: 14, borderRadius: 10, alignItems: 'center' },
  saveButtonText: { color: theme.bg, fontWeight: '700' },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: theme.text, marginTop: 8, marginBottom: 10 },
  empty: { backgroundColor: theme.card, padding: 20, borderRadius: 12, alignItems: 'center' },
  emptyText: { color: theme.textSub },
  card: { backgroundColor: theme.card, borderRadius: 12, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: theme.border },
  eventType: { color: theme.accent, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', marginBottom: 4 },
  eventTitle: { color: theme.text, fontSize: 17, fontWeight: '800', marginBottom: 4 },
  eventMeta: { color: theme.textSub, fontSize: 13, marginBottom: 2 },
  eventBody: { color: theme.text, fontSize: 14, marginTop: 8, lineHeight: 20 },
  eventBy: { color: theme.textMuted, fontSize: 12, marginTop: 10 },
});
