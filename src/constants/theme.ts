/**
 * Colours and fonts from the Figma design file (Koseli tokens).
 * Light and dark values come straight from the design frames.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#1B1F1C',
    textSecondary: '#6B7770',
    background: '#F5F8F5',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#E1E7E2',
    border: '#DCE3DE',
    primary: '#1E8A4C',
    accent: '#E8A317',
    danger: '#C62828',
    success: '#2E7D4F',
    onPrimary: '#FFFFFF',
  },
  dark: {
    text: '#EEF3F0',
    textSecondary: '#A3B0A8',
    background: '#101512',
    backgroundElement: '#18201B',
    backgroundSelected: '#2A3731',
    border: '#2A3731',
    primary: '#34A565',
    accent: '#E8A317',
    danger: '#FF8A80',
    success: '#3DA66A',
    onPrimary: '#101512',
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
