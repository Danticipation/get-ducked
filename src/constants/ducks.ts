export interface DuckType {
  id: string;
  name: string;
  description: string;
  rarity: 'common' | 'uncommon' | 'rare' | 'legendary';
  unlockHint: string;
  defaultUnlocked: boolean;
}

export const DUCK_REGISTRY: DuckType[] = [
  {
    id: 'classic',
    name: 'Classic Duck',
    description: 'The original. No frills, all quack.',
    rarity: 'common',
    unlockHint: 'Starter duck',
    defaultUnlocked: true,
  },
  {
    id: 'trail',
    name: 'Trail Duck',
    description: 'Built for the dirt. Never stays clean.',
    rarity: 'common',
    unlockHint: 'Starter duck',
    defaultUnlocked: true,
  },
  {
    id: 'racer',
    name: 'Racer Duck',
    description: 'Speed demon. Goggles on, world off.',
    rarity: 'common',
    unlockHint: 'Starter duck',
    defaultUnlocked: true,
  },
  {
    id: 'night',
    name: 'Night Duck',
    description: 'Strikes after dark. Never seen coming.',
    rarity: 'uncommon',
    unlockHint: 'Duck 3 times between 10PM and 5AM',
    defaultUnlocked: false,
  },
  {
    id: 'nerd',
    name: 'Nerd Duck',
    description: 'Calculated. Methodical. Relentless.',
    rarity: 'uncommon',
    unlockHint: 'Reach 50 total points',
    defaultUnlocked: false,
  },
  {
    id: 'jeep',
    name: 'Jeep Duck',
    description: 'Only drives one thing. You know what it is.',
    rarity: 'uncommon',
    unlockHint: 'Add a Jeep nickname to your profile',
    defaultUnlocked: false,
  },
  {
    id: 'business',
    name: 'Business Duck',
    description: 'Strictly professional. Ducking is business.',
    rarity: 'uncommon',
    unlockHint: 'Duck 10 different people',
    defaultUnlocked: false,
  },
  {
    id: 'punk',
    name: 'Punk Duck',
    description: 'Rules? What rules.',
    rarity: 'rare',
    unlockHint: 'Get revenge on 3 different players',
    defaultUnlocked: false,
  },
  {
    id: 'blue',
    name: 'Blue Duck',
    description: 'Calm. Cool. Collected.',
    rarity: 'rare',
    unlockHint: 'Hit a 5-duck streak',
    defaultUnlocked: false,
  },
  {
    id: 'green',
    name: 'Green Duck',
    description: 'One with nature. Dirt included.',
    rarity: 'rare',
    unlockHint: 'Duck someone before 6AM',
    defaultUnlocked: false,
  },
  {
    id: 'red',
    name: 'Red Duck',
    description: 'Fury mode. Target locked.',
    rarity: 'rare',
    unlockHint: 'Land a duck chain of 3+',
    defaultUnlocked: false,
  },
  {
    id: 'purple',
    name: 'Purple Duck',
    description: 'Mysterious. Royal energy.',
    rarity: 'rare',
    unlockHint: 'Reach 200 total points',
    defaultUnlocked: false,
  },
  {
    id: 'vip',
    name: 'VIP Duck',
    description: 'Crowned. Feared. Legendary.',
    rarity: 'legendary',
    unlockHint: 'Reach Supreme Duckinator rank',
    defaultUnlocked: false,
  },
];

export const DUCK_IMAGES: Record<string, any> = {
  classic: require('../../assets/duck-classic.png'),
  trail: require('../../assets/duck-trail.png'),
  racer: require('../../assets/duck-racer.png'),
  night: require('../../assets/duck-night.png'),
  nerd: require('../../assets/duck-nerd.png'),
  jeep: require('../../assets/duck-jeep.png'),
  business: require('../../assets/duck-business.png'),
  punk: require('../../assets/duck-punk.png'),
  blue: require('../../assets/duck-blue.png'),
  green: require('../../assets/duck-green.png'),
  red: require('../../assets/duck-red.png'),
  purple: require('../../assets/duck-purple.png'),
  vip: require('../../assets/duck-vip.png'),
};

export const DEFAULT_DUCKS = ['classic', 'trail', 'racer'];

export const RARITY_COLORS: Record<string, string> = {
  common: '#A3A3A3',
  uncommon: '#22C8FF',
  rare: '#A855F7',
  legendary: '#FFB800',
};
