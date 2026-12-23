import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { DUCK_IMAGES, DUCK_REGISTRY } from '../constants/ducks';
import { getQrAccessory, getQrPalette } from '../constants/qrCustomization';
import type { QrStyle } from '../types';

interface Props {
  value: string;
  style: QrStyle;
  qrSize?: number;
}

export default function DuckQRCard({ value, style, qrSize = 180 }: Props) {
  const palette = getQrPalette(style.paletteId);
  const accessory = getQrAccessory(style.accessoryId);
  const duck = DUCK_REGISTRY.find((d) => d.id === style.duckId);
  const duckImage = DUCK_IMAGES[style.duckId] ?? DUCK_IMAGES.classic;

  return (
    <View style={[styles.card, { backgroundColor: palette.cardBg, borderColor: palette.accent }]}>
      <View style={styles.headerRow}>
        <Text style={[styles.brand, { color: palette.accent }]}>DUCK U</Text>
        <Text style={[styles.brandSub, { color: palette.text }]}>{duck?.name ?? 'Classic Duck'}</Text>
      </View>

      <View style={styles.duckWrap}>
        <Image source={duckImage} style={styles.duck} resizeMode="contain" />
        {accessory.emoji ? (
          <Text style={styles.accessory} accessibilityLabel={accessory.name}>
            {accessory.emoji}
          </Text>
        ) : null}
      </View>

      <View style={[styles.qrBox, { backgroundColor: palette.qrBg }]}>
        <QRCode value={value} size={qrSize} backgroundColor={palette.qrBg} color={palette.qrFg} />
      </View>

      <Text style={[styles.footer, { color: palette.accent }]}>SCAN ME - DON&apos;T BE WACK</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    maxWidth: 300,
    alignSelf: 'center',
    borderRadius: 20,
    borderWidth: 3,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  headerRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  brand: { fontSize: 16, fontWeight: '900', letterSpacing: 1 },
  brandSub: { fontSize: 10, fontWeight: '600', opacity: 0.85 },
  duckWrap: { alignItems: 'center', justifyContent: 'center', marginVertical: 4 },
  duck: { width: 84, height: 84 },
  accessory: { position: 'absolute', top: 0, right: -6, fontSize: 24 },
  qrBox: { borderRadius: 14, padding: 10, marginTop: 4 },
  footer: { fontSize: 9, fontWeight: '800', letterSpacing: 0.8, marginTop: 10 },
});
