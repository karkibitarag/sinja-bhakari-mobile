/**
 * Colours and fonts. Deep forest green with white on it, cool light-grey tiles, white cards and round controls.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#14181A',
    textSecondary: '#616975',
    background: '#F5F6FA',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#E9ECF2',
    border: '#E5E8EF',
    primary: '#264D43', // fills: buttons, open tab, selected category
    primaryText: '#264D43', // green text, icons and outlines. Lighter than primary in dark.
    accent: '#E8A317',
    danger: '#C62828',
    success: '#2E7D4F',
    onPrimary: '#FFFFFF',
    warningBackground: '#FFF4DC',
    warningText: '#8A5A00',
  },
  dark: {
    text: '#EEF3F0',
    textSecondary: '#A5B5AF',
    background: '#0E1815',
    backgroundElement: '#16241F',
    backgroundSelected: '#263B35',
    border: '#263B35',
    primary: '#3B7869',
    primaryText: '#8FCDBB',
    accent: '#E8A317',
    danger: '#FF8A80',
    success: '#3DA66A',
    onPrimary: '#FFFFFF',
    // Not in the Figma frames: added so warnings stay readable in dark.
    warningBackground: '#33270D',
    warningText: '#F2C55C',
  },
} as const;

// Inter is loaded in the root layout (see src/app/_layout.tsx).
export const Font = {
  regular: 'Inter_400Regular',
  semi: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  // Nepali (Devanagari) text uses this font, because Inter has no Devanagari glyphs.
  nepali: 'NotoSansDevanagari_400Regular',
  nepaliSemi: 'NotoSansDevanagari_600SemiBold',
} as const;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
