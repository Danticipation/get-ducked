export const theme = {
  bg: '#0A0A0A',
  card: '#171717',
  cardAlt: '#262626',
  accent: '#FFB800',
  accentHover: '#E6A600',
  text: '#FFFFFF',
  textSub: '#A3A3A3',
  textMuted: '#666666',
  border: '#2E2E2E',
  success: '#16a34a',
  danger: '#dc2626',
  streakOrange: '#FB923C',
} as const;

export type Theme = typeof theme;
