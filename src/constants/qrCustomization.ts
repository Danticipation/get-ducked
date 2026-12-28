import type { QrPosition, QrStyle } from '../types';

export interface QrPalette {
  id: string;
  name: string;
  cardBg: string;
  accent: string;
  text: string;
  qrBg: string;
  qrFg: string;
}

export const QR_PALETTES: QrPalette[] = [
  {
    id: 'classic-yellow',
    name: 'Classic Yellow',
    cardBg: '#0A0A0A',
    accent: '#FFB800',
    text: '#FFFFFF',
    qrBg: '#FFFFFF',
    qrFg: '#0A0A0A',
  },
  {
    id: 'midnight',
    name: 'Midnight',
    cardBg: '#0F172A',
    accent: '#38BDF8',
    text: '#E0F2FE',
    qrBg: '#FFFFFF',
    qrFg: '#0F172A',
  },
  {
    id: 'trail-green',
    name: 'Trail Green',
    cardBg: '#0F1F14',
    accent: '#4ADE80',
    text: '#DCFCE7',
    qrBg: '#F0FDF4',
    qrFg: '#14532D',
  },
  {
    id: 'punk-purple',
    name: 'Punk Purple',
    cardBg: '#1B1030',
    accent: '#C084FC',
    text: '#F3E8FF',
    qrBg: '#FAF5FF',
    qrFg: '#3B0764',
  },
  {
    id: 'racer-red',
    name: 'Racer Red',
    cardBg: '#200A0A',
    accent: '#F87171',
    text: '#FEE2E2',
    qrBg: '#FEF2F2',
    qrFg: '#450A0A',
  },
  {
    id: 'desert-sand',
    name: 'Desert Sand',
    cardBg: '#2A2014',
    accent: '#F59E0B',
    text: '#FEF3C7',
    qrBg: '#FFFBEB',
    qrFg: '#431407',
  },
];

export interface QrAccessory {
  id: string;
  name: string;
  emoji: string;
}

export const QR_ACCESSORIES: QrAccessory[] = [
  { id: 'none', name: 'None', emoji: '' },
  { id: 'shades', name: 'Shades', emoji: '😎' },
  { id: 'cap', name: 'Cap', emoji: '🧢' },
  { id: 'crown', name: 'Crown', emoji: '👑' },
  { id: 'bandana', name: 'Bandana', emoji: '🧣' },
  { id: 'star', name: 'Star', emoji: '⭐' },
];

export const DEFAULT_QR_POSITION: QrPosition = { x: 0.5, y: 0.72 };

export const DEFAULT_QR_STYLE: Required<QrStyle> = {
  duckId: 'classic',
  paletteId: 'classic-yellow',
  accessoryId: 'none',
  qrPosition: DEFAULT_QR_POSITION,
};

export function clampQrPosition(position?: Partial<QrPosition> | null): QrPosition {
  const x = typeof position?.x === 'number' && Number.isFinite(position.x) ? position.x : DEFAULT_QR_POSITION.x;
  const y = typeof position?.y === 'number' && Number.isFinite(position.y) ? position.y : DEFAULT_QR_POSITION.y;
  return {
    x: Math.max(0, Math.min(1, x)),
    y: Math.max(0, Math.min(1, y)),
  };
}

export function resolveQrStyle(style?: Partial<QrStyle> | null): Required<QrStyle> {
  return {
    duckId: style?.duckId ?? DEFAULT_QR_STYLE.duckId,
    paletteId: style?.paletteId ?? DEFAULT_QR_STYLE.paletteId,
    accessoryId: style?.accessoryId ?? DEFAULT_QR_STYLE.accessoryId,
    qrPosition: clampQrPosition(style?.qrPosition),
  };
}

export function getQrPalette(paletteId: string): QrPalette {
  return QR_PALETTES.find((p) => p.id === paletteId) ?? QR_PALETTES[0];
}

export function getQrAccessory(accessoryId: string): QrAccessory {
  return QR_ACCESSORIES.find((a) => a.id === accessoryId) ?? QR_ACCESSORIES[0];
}
