import React from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Modal,
} from 'react-native';
import { DUCK_REGISTRY, DUCK_IMAGES, RARITY_COLORS } from '../constants/ducks';
import { theme } from '../constants/theme';

interface Props {
  duckIds: string[];
  onDismiss: () => void;
}

export default function DuckUnlockedModal({ duckIds, onDismiss }: Props) {
  if (duckIds.length === 0) return null;

  const isMulti = duckIds.length > 1;
  const title = isMulti
    ? `${duckIds.length} New Ducks Unlocked!`
    : 'New Duck Unlocked!';

  return (
    <Modal transparent animationType="fade" visible>
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <Text style={styles.title}>{title}</Text>
          <View style={styles.duckRow}>
            {duckIds.map((id) => {
              const duck = DUCK_REGISTRY.find((d) => d.id === id);
              const img = DUCK_IMAGES[id] || DUCK_IMAGES.classic;
              const rarityColor = duck ? RARITY_COLORS[duck.rarity] || theme.textMuted : theme.textMuted;
              return (
                <View key={id} style={styles.duckCard}>
                  <View style={[styles.duckImgWrap, { borderColor: rarityColor }]}>
                    <Image source={img} style={styles.duckImg} resizeMode="contain" />
                  </View>
                  <Text style={styles.duckName}>{duck?.name ?? id}</Text>
                  <Text style={[styles.duckRarity, { color: rarityColor }]}>{duck?.rarity ?? ''}</Text>
                  <Text style={styles.duckDesc}>{duck?.description ?? ''}</Text>
                </View>
              );
            })}
          </View>
          <TouchableOpacity style={styles.button} onPress={onDismiss} activeOpacity={0.7}>
            <Text style={styles.buttonText}>Nice.</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modal: {
    backgroundColor: theme.card,
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '900',
    color: theme.accent,
    textAlign: 'center',
    marginBottom: 16,
  },
  duckRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 20,
  },
  duckCard: {
    alignItems: 'center',
    width: 120,
  },
  duckImgWrap: {
    width: 80,
    height: 80,
    borderRadius: 16,
    borderWidth: 2,
    backgroundColor: theme.cardAlt,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  duckImg: { width: 56, height: 56 },
  duckName: { fontSize: 12, fontWeight: '700', color: theme.text, textAlign: 'center' },
  duckRarity: { fontSize: 9, textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 2 },
  duckDesc: { fontSize: 10, color: theme.textMuted, textAlign: 'center', marginTop: 4 },
  button: {
    backgroundColor: theme.accent,
    paddingHorizontal: 40,
    paddingVertical: 14,
    borderRadius: 10,
  },
  buttonText: { color: theme.bg, fontWeight: '700', fontSize: 16 },
});
