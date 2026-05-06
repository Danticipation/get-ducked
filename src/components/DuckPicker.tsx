import React from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { DUCK_REGISTRY, DUCK_IMAGES, DEFAULT_DUCKS, RARITY_COLORS } from '../constants/ducks';
import { theme } from '../constants/theme';

interface DuckPickerProps {
  unlockedDucks?: string[];
  targetName: string;
  onSelect: (duckId: string) => void;
  onCancel: () => void;
}

export default function DuckPicker({ unlockedDucks, targetName, onSelect, onCancel }: DuckPickerProps) {
  const raw = unlockedDucks && unlockedDucks.length > 0 ? unlockedDucks : [];
const unlocked = Array.from(new Set([...DEFAULT_DUCKS, ...raw]));


  const handleTap = (id: string, isLocked: boolean) => {
    if (isLocked) {
      const duck = DUCK_REGISTRY.find((d) => d.id === id);
      Alert.alert(duck?.name ?? 'Locked', duck?.unlockHint ?? 'Keep playing to unlock.');
      return;
    }
    onSelect(id);
  };

  return (
    <View style={styles.overlay}>
      <View style={styles.modal}>
        <Text style={styles.title}>Pick a duck for {targetName}</Text>
        <Text style={styles.subtitle}>Choose wisely.</Text>
        <ScrollView contentContainerStyle={styles.grid}>
          {DUCK_REGISTRY.map((duck) => {
            const isLocked = !unlocked.includes(duck.id);
            const borderColor = isLocked ? theme.border : RARITY_COLORS[duck.rarity] || theme.border;
            return (
              <TouchableOpacity
                key={duck.id}
                style={[styles.cell, { borderColor }]}
                onPress={() => handleTap(duck.id, isLocked)}
                activeOpacity={0.7}
              >
                <Image
                  source={DUCK_IMAGES[duck.id]}
                  style={[styles.duckImg, isLocked ? styles.lockedImg : null]}
                  resizeMode="contain"
                />
                <Text style={[styles.duckName, isLocked ? styles.lockedText : null]} numberOfLines={1}>
                  {isLocked ? '?' : duck.name.replace(' Duck', '')}
                </Text>
                {isLocked ? null : (
                  <Text style={[styles.rarityLabel, { color: borderColor }]}>
                    {duck.rarity}
                  </Text>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
        <TouchableOpacity style={styles.cancelButton} onPress={onCancel} activeOpacity={0.7}>
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    padding: 16,
  },
  modal: {
    backgroundColor: theme.card,
    borderRadius: 16,
    padding: 16,
    maxHeight: '80%',
  },
  title: { fontSize: 18, fontWeight: '900', color: theme.text, textAlign: 'center', marginBottom: 2 },
  subtitle: { fontSize: 12, color: theme.textMuted, textAlign: 'center', marginBottom: 12 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    paddingBottom: 8,
  },
  cell: {
    width: 96,
    alignItems: 'center',
    padding: 8,
    borderRadius: 12,
    borderWidth: 2,
    backgroundColor: theme.cardAlt,
  },
  duckImg: { width: 64, height: 64, marginBottom: 4 },
  lockedImg: { opacity: 0.25 },
  duckName: { fontSize: 11, color: theme.text, textAlign: 'center' },
  lockedText: { color: theme.textMuted },
  rarityLabel: { fontSize: 6, textTransform: 'uppercase', letterSpacing: 0.3, marginTop: 2 },
  cancelButton: { padding: 14, alignItems: 'center' },
  cancelText: { color: theme.textSub, fontWeight: '600' },
});
