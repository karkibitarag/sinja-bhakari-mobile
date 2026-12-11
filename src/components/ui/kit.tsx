// Shared building blocks for every screen. Colours, type and spacing come from the Figma tokens.
import type { PropsWithChildren, ReactNode } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ImageSourcePropType,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Font } from '@/constants/theme';
import { useAppearance } from '@/lib/appearance';
import { useLanguage } from '@/lib/language';

export type Tokens = { [K in keyof typeof Colors.light]: string };

// The app is light-only for now, to match the light Figma frames.
// Dark mode can be added later from the dark frames in Figma.
export function useTokens(): Tokens {
  const { mode } = useAppearance();
  return Colors[mode];
}

// Type scale from the Figma text styles.
export const typeScale = {
  h1: { fontFamily: Font.semi, fontSize: 24, lineHeight: 32 },
  h2: { fontFamily: Font.semi, fontSize: 20, lineHeight: 28 },
  body: { fontFamily: Font.regular, fontSize: 16, lineHeight: 24 },
  small: { fontFamily: Font.regular, fontSize: 14, lineHeight: 20 },
  label: { fontFamily: Font.semi, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: Font.regular, fontSize: 12, lineHeight: 16 },
} satisfies Record<string, TextStyle>;

export type Tone = 'text' | 'muted' | 'primary' | 'danger' | 'success' | 'onPrimary';

type TxtProps = TextProps & { variant?: keyof typeof typeScale; tone?: Tone };

export function Txt({ variant = 'body', tone = 'text', style, children, ...rest }: TxtProps) {
  const t = useTokens();
  const { t: tl } = useLanguage();
  const toneColor: Record<Tone, string> = {
    text: t.text,
    muted: t.textSecondary,
    primary: t.primary,
    danger: t.danger,
    success: t.success,
    onPrimary: t.onPrimary,
  };
  const shown = typeof children === 'string' ? tl(children) : children;
  return <Text {...rest} style={[typeScale[variant], { color: toneColor[tone] }, style]}>{shown}</Text>;
}

// Full screen wrapper. Pass scroll for long forms and lists.
export function Screen({
  children,
  scroll = false,
  bg,
}: PropsWithChildren<{ scroll?: boolean; bg?: string }>) {
  const t = useTokens();
  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: bg ?? t.background }]} edges={['top', 'left', 'right']}>
      {scroll ? (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.fill, styles.content]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function AppBar({
  title,
  showBack = true,
  onBack,
  right,
}: {
  title: string;
  showBack?: boolean;
  onBack?: () => void;
  right?: ReactNode;
}) {
  const t = useTokens();
  const router = useRouter();
  const { t: tl } = useLanguage();
  return (
    <View style={[styles.appBar, { backgroundColor: t.backgroundElement, borderBottomColor: t.border }]}>
      <View style={styles.appBarSide}>
        {showBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tl("Back")}
            hitSlop={12}
            onPress={onBack ?? (() => router.back())}
            style={styles.backButton}>
            <Text style={{ fontSize: 28, lineHeight: 30, color: t.text }}>‹</Text>
          </Pressable>
        ) : null}
      </View>
      <Txt variant="h2" numberOfLines={1} style={styles.appBarTitle}>
        {tl(title)}
      </Txt>
      <View style={[styles.appBarSide, styles.appBarRight]}>{right}</View>
    </View>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  style,
}: {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTokens();
  const { t: tl } = useLanguage();
  const look = {
    primary: { bg: t.primary, fg: t.onPrimary, border: t.primary },
    secondary: { bg: t.backgroundElement, fg: t.text, border: t.border },
    ghost: { bg: 'transparent', fg: t.primary, border: 'transparent' },
    danger: { bg: 'transparent', fg: t.danger, border: 'transparent' },
  }[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tl(label)}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: disabled ? t.backgroundSelected : look.bg,
          borderColor: disabled ? t.backgroundSelected : look.border,
          opacity: pressed ? 0.85 : 1,
        },
        style,
      ]}>
      <Text
        style={[
          typeScale.label,
          { fontSize: 16, color: disabled ? t.textSecondary : look.fg, textAlign: 'center' },
        ]}>
        {tl(label)}
      </Text>
    </Pressable>
  );
}

export function Field({
  label,
  hint,
  multiline,
  prefix,
  style,
  ...input
}: { label: string; hint?: string; prefix?: string } & TextInputProps) {
  const t = useTokens();
  const { t: tl } = useLanguage();
  return (
    <View style={styles.field}>
      <Txt variant="label">{label}</Txt>
      <View style={styles.fieldRow}>
        {prefix ? (
          <View style={[styles.prefix, { borderColor: t.border, backgroundColor: t.backgroundSelected }]}>
            <Txt variant="small" tone="muted">
              {prefix}
            </Txt>
          </View>
        ) : null}
        <TextInput
          placeholderTextColor={t.textSecondary}
          placeholder={input.placeholder ? tl(input.placeholder) : undefined}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          style={[
            styles.input,
            {
              color: t.text,
              backgroundColor: t.background,
              borderColor: t.border,
              minHeight: multiline ? 96 : 52,
              flex: prefix ? 1 : undefined,
            },
            style,
          ]}
          {...input}
        />
      </View>
      {hint ? <Txt variant="caption" tone="muted">{tl(hint)}</Txt> : null}
    </View>
  );
}

export function Chip({
  label,
  selected = false,
  onPress,
  compact = false,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  compact?: boolean; // 32 px chips, as on the search screen in Figma
}) {
  const t = useTokens();
  const { t: tl } = useLanguage();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.chip,
        compact && styles.chipCompact,
        {
          backgroundColor: selected ? t.primary : t.backgroundElement,
          borderColor: selected ? t.primary : t.border,
        },
      ]}>
      <Text style={[typeScale.label, { fontSize: compact ? 14 : 13, color: selected ? t.onPrimary : t.text }]}>{tl(label)}</Text>
    </Pressable>
  );
}

export function Card({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  const t = useTokens();
  return (
    <View style={[styles.card, { backgroundColor: t.backgroundElement, borderColor: t.border }, style]}>
      {children}
    </View>
  );
}

export type PillTone = 'primary' | 'neutral' | 'warning' | 'danger';

export function Pill({ label, tone = 'neutral' }: { label: string; tone?: PillTone }) {
  const t = useTokens();
  const { t: tl } = useLanguage();
  const look = {
    primary: { border: t.primary, fg: t.primary },
    neutral: { border: t.border, fg: t.textSecondary },
    warning: { border: '#E8A317', fg: '#8A5A00' },
    danger: { border: t.danger, fg: t.danger },
  }[tone];
  return (
    <View style={[styles.pill, { borderColor: look.border }]}>
      <Text style={[typeScale.caption, { fontFamily: Font.semi, color: look.fg }]}>{tl(label)}</Text>
    </View>
  );
}

export function Stepper({
  value,
  onChange,
  min = 0,
  max = 99,
}: {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
}) {
  const t = useTokens();
  const step = (label: string, next: number, a11y: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      disabled={next < min || next > max}
      onPress={() => onChange(next)}
      style={[
        styles.stepButton,
        {
          borderColor: t.border,
          backgroundColor: t.backgroundElement,
          opacity: next < min || next > max ? 0.4 : 1,
        },
      ]}>
      <Text style={[typeScale.h2, { color: t.text }]}>{label}</Text>
    </Pressable>
  );
  return (
    <View style={styles.stepper}>
      {step('−', value - 1, 'Decrease')}
      <Txt variant="h2" style={styles.stepValue}>
        {value}
      </Txt>
      {step('+', value + 1, 'Increase')}
    </View>
  );
}

export function Segmented<V extends string>({
  options,
  value,
  onChange,
}: {
  options: { label: string; value: V }[];
  value: V;
  onChange: (next: V) => void;
}) {
  const t = useTokens();
  const { t: tl } = useLanguage();
  return (
    <View style={[styles.segmented, { backgroundColor: t.background, borderColor: t.border }]}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[
              styles.segment,
              selected ? { backgroundColor: t.backgroundElement } : null,
            ]}>
            <Text style={[typeScale.label, { color: selected ? t.text : t.textSecondary }]}>
              {tl(option.label)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// Product photo, or a neutral placeholder until the photo is supplied.
export function ProductImage({
  source,
  height = 110,
  radius = 12,
}: {
  source?: ImageSourcePropType;
  height?: number;
  radius?: number;
}) {
  const t = useTokens();
  if (source) {
    return <Image source={source} style={{ width: '100%', height, borderRadius: radius }} resizeMode="cover" />;
  }
  return (
    <View
      style={[
        styles.placeholder,
        { height, borderRadius: radius, backgroundColor: t.backgroundSelected },
      ]}>
      <Txt variant="caption" tone="muted">
        Photo coming soon
      </Txt>
    </View>
  );
}

export function BottomBar({ children }: PropsWithChildren) {
  const t = useTokens();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.bottomBar,
        {
          backgroundColor: t.backgroundElement,
          borderTopColor: t.border,
          paddingBottom: Math.max(insets.bottom - 8, 8),
        },
      ]}>
      {children}
    </View>
  );
}

export function Banner({
  title,
  children,
  tone = 'info',
}: PropsWithChildren<{ title?: string; tone?: 'info' | 'warning' }>) {
  const t = useTokens();
  const look =
    tone === 'warning'
      ? { bg: '#FFF4DC', border: '#E8A317' }
      : { bg: t.backgroundElement, border: t.border };
  return (
    <View style={[styles.banner, { backgroundColor: look.bg, borderColor: look.border }]}>
      {title ? <Txt variant="label">{title}</Txt> : null}
      <Txt variant="small" tone="muted">
        {children}
      </Txt>
    </View>
  );
}

export function Skeleton({
  width,
  height,
  radius = 8,
}: {
  width?: ViewStyle['width'];
  height: number;
  radius?: number;
}) {
  const t = useTokens();
  return <View style={{ width, height, borderRadius: radius, backgroundColor: t.backgroundSelected }} />;
}

export function RadioRow({
  label,
  description,
  selected,
  onPress,
}: {
  label: string;
  description?: string;
  selected: boolean;
  onPress?: () => void;
}) {
  const t = useTokens();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[
        styles.radioRow,
        { backgroundColor: t.backgroundElement, borderColor: selected ? t.primary : t.border },
      ]}>
      <View style={[styles.radioOuter, { borderColor: selected ? t.primary : t.textSecondary }]}>
        {selected ? <View style={[styles.radioInner, { backgroundColor: t.primary }]} /> : null}
      </View>
      <View style={styles.radioText}>
        <Txt variant="label">{label}</Txt>
        {description ? (
          <Txt variant="caption" tone="muted">
            {description}
          </Txt>
        ) : null}
      </View>
    </Pressable>
  );
}

export function Row({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  return <View style={[styles.row, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: 16, paddingBottom: 32, gap: 16, flexGrow: 1 },
  appBar: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 8,
  },
  appBarSide: { width: 72, justifyContent: 'center' },
  appBarRight: { alignItems: 'flex-end' },
  appBarTitle: { flex: 1, textAlign: 'center' },
  backButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  button: {
    minHeight: 52,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  field: { gap: 6 },
  fieldRow: { flexDirection: 'row', gap: 8 },
  prefix: {
    height: 52,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: Font.regular,
    fontSize: 16,
  },
  chip: {
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipCompact: { height: 32, borderRadius: 16 },
  card: { borderWidth: 1, borderRadius: 12, padding: 16, gap: 8 },
  pill: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepButton: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: { minWidth: 28, textAlign: 'center' },
  segmented: { flexDirection: 'row', borderRadius: 10, padding: 3, height: 44, borderWidth: 1 },
  segment: { flex: 1, height: 38, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  placeholder: { width: '100%', alignItems: 'center', justifyContent: 'center' },
  bottomBar: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 12,
  },
  banner: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 4 },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: { width: 10, height: 10, borderRadius: 5 },
  radioText: { flex: 1, gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
});
