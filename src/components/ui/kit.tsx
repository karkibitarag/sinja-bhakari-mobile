// Shared building blocks for every screen. Colours, type and spacing come from the Figma tokens.
import { Children, isValidElement, useState, type PropsWithChildren, type ReactNode } from 'react';
import {
  ActivityIndicator,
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

import { Icon, type IconName } from '@/components/ui/icon';
import { Colors, Font } from '@/constants/theme';
import { useAppearance } from '@/lib/appearance';
import { useLanguage, type Lang } from '@/lib/language';

export type Tokens = { [K in keyof typeof Colors.light]: string };

// Colours for the light or dark setting chosen on the Account or Settings screen.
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

// Inter has no Devanagari letters, so Nepali text uses the Noto font at the same weight.
// Pass the text itself when it is known; otherwise the app language decides.
export function fontFor(family: string, lang: Lang, text?: string): string {
  const nepali = text === undefined ? lang === 'ne' : /[\u0900-\u097F]/.test(text);
  if (!nepali) return family;
  return family === Font.regular ? Font.nepali : Font.nepaliSemi;
}

export type Tone = 'text' | 'muted' | 'primary' | 'danger' | 'success' | 'onPrimary';

type TxtProps = TextProps & { variant?: keyof typeof typeScale; tone?: Tone };

export function Txt({ variant = 'body', tone = 'text', style, children, ...rest }: TxtProps) {
  const t = useTokens();
  const { t: tl, lang } = useLanguage();
  const toneColor: Record<Tone, string> = {
    text: t.text,
    muted: t.textSecondary,
    primary: t.primaryText,
    danger: t.danger,
    success: t.success,
    onPrimary: t.onPrimary,
  };
  const shown = typeof children === 'string' ? tl(children) : children;
  const scale = typeScale[variant];
  const fontFamily = fontFor(scale.fontFamily, lang, typeof shown === 'string' ? shown : undefined);
  return <Text {...rest} style={[scale, { fontFamily, color: toneColor[tone] }, style]}>{shown}</Text>;
}

// Full screen wrapper. Pass scroll for long forms and lists.
// An AppBar placed first inside it is fixed at the top, edge to edge, and does not scroll away.
export function Screen({
  children,
  scroll = false,
  bg,
}: PropsWithChildren<{ scroll?: boolean; bg?: string }>) {
  const t = useTokens();
  const all = Children.toArray(children);
  const bar = all.find((child) => isValidElement(child) && child.type === AppBar);
  const content = all.filter((child) => child !== bar);
  return (
    <SafeAreaView
      style={[styles.fill, { backgroundColor: bg ?? t.background }]}
      edges={bar ? ['left', 'right'] : ['top', 'left', 'right']}>
      {bar}
      {scroll ? (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {content}
        </ScrollView>
      ) : (
        <View style={[styles.fill, styles.content]}>{content}</View>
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
  const insets = useSafeAreaInsets();
  const { t: tl } = useLanguage();
  return (
    <View
      style={[
        styles.appBar,
        {
          height: 64 + insets.top,
          paddingTop: insets.top,
          backgroundColor: t.background,
        },
      ]}>
      <View style={styles.appBarSide}>
        {showBack ? (
          <IconButton icon="back" label="Back" onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')))} />
        ) : null}
      </View>
      <Txt variant="h2" numberOfLines={1} style={styles.appBarTitle}>
        {tl(title)}
      </Txt>
      <View style={[styles.appBarSide, styles.appBarRight]}>{right}</View>
    </View>
  );
}

// A round grey button holding one icon. The label is spoken, not shown.
export function IconButton({
  icon,
  label,
  onPress,
  size = 44,
  tone = 'neutral',
}: {
  icon: IconName;
  label: string;
  onPress?: () => void;
  size?: number;
  tone?: 'neutral' | 'primary';
}) {
  const t = useTokens();
  const { t: tl } = useLanguage();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tl(label)}
      hitSlop={Math.max(0, (48 - size) / 2)}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconButton,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: tone === 'primary' ? t.primary : t.backgroundSelected,
          opacity: pressed ? 0.7 : 1,
        },
      ]}>
      <Icon name={icon} size={Math.round(size * 0.5)} color={tone === 'primary' ? t.onPrimary : t.text} />
    </Pressable>
  );
}

// The closing action of a purchase: a green bar with the amount, and the action in a light pill inside it.
// The whole bar is one button.
export function AmountButton({
  amount,
  label,
  onPress,
  disabled = false,
}: {
  amount: string;
  label: string;
  onPress?: () => void;
  disabled?: boolean;
}) {
  const t = useTokens();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.amountButton,
        { backgroundColor: disabled ? t.backgroundSelected : t.primary, opacity: pressed ? 0.85 : 1 },
      ]}>
      <Txt variant="h2" numberOfLines={1} style={[styles.amount, { color: disabled ? t.textSecondary : t.onPrimary }]}>
        {amount}
      </Txt>
      <View style={[styles.amountAction, { backgroundColor: t.backgroundElement }]}>
        <Txt variant="label" tone={disabled ? 'muted' : 'text'} numberOfLines={1} style={styles.amountLabel}>
          {label}
        </Txt>
      </View>
    </Pressable>
  );
}

// White panel with rounded top corners that closes a screen: product details, order summary.
export function Sheet({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  const t = useTokens();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.sheet, { backgroundColor: t.backgroundElement, paddingBottom: 16 + insets.bottom }, style]}>
      {children}
    </View>
  );
}

// One department in the home row: a round icon with its name below.
export function CategoryBubble({
  icon,
  label,
  selected,
  onPress,
}: {
  icon: IconName;
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const t = useTokens();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.bubble, { opacity: pressed ? 0.7 : 1 }]}>
      <View
        style={[
          styles.bubbleDisc,
          {
            backgroundColor: selected ? t.primary : t.backgroundElement,
            borderColor: selected ? t.primary : t.border,
          },
        ]}>
        <Icon name={icon} size={26} color={selected ? t.onPrimary : t.primaryText} />
      </View>
      <Txt variant="caption" tone={selected ? 'primary' : 'text'} numberOfLines={2} style={styles.bubbleLabel}>
        {label}
      </Txt>
    </Pressable>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  icon,
  style,
}: {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean; // shows a spinner and ignores taps while a request runs
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTokens();
  const { t: tl, lang } = useLanguage();
  const look = {
    primary: { bg: t.primary, fg: t.onPrimary, border: t.primary },
    secondary: { bg: t.backgroundElement, fg: t.text, border: t.border },
    ghost: { bg: 'transparent', fg: t.primaryText, border: 'transparent' },
    danger: { bg: 'transparent', fg: t.danger, border: 'transparent' },
  }[variant];
  const fg = disabled ? t.textSecondary : look.fg;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tl(label)}
      accessibilityState={{ disabled, busy: loading }}
      disabled={disabled || loading}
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
      {loading ? <ActivityIndicator size="small" color={fg} /> : null}
      {icon && !loading ? <Icon name={icon} size={20} color={fg} /> : null}
      <Text
        style={[
          typeScale.label,
          { fontFamily: fontFor(Font.semi, lang, tl(label)), fontSize: 16, color: fg, textAlign: 'center', flexShrink: 1 },
        ]}>
        {tl(label)}
      </Text>
    </Pressable>
  );
}

export function Field({
  label,
  hint,
  error,
  multiline,
  prefix,
  style,
  onFocus,
  onBlur,
  ...input
}: { label: string; hint?: string; error?: string; prefix?: string } & TextInputProps) {
  const t = useTokens();
  const { t: tl, lang } = useLanguage();
  const [focused, setFocused] = useState(false);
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
          accessibilityLabel={tl(label)}
          {...input}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          placeholderTextColor={t.textSecondary}
          placeholder={input.placeholder ? tl(input.placeholder) : undefined}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          style={[
            styles.input,
            {
              color: t.text,
              fontFamily: fontFor(Font.regular, lang),
              backgroundColor: t.backgroundElement,
              borderColor: error ? t.danger : focused ? t.primaryText : t.border,
              minHeight: multiline ? 96 : 52,
            },
            style,
          ]}
        />
      </View>
      {error ? (
        <Txt variant="caption" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </Txt>
      ) : hint ? (
        <Txt variant="caption" tone="muted">
          {hint}
        </Txt>
      ) : null}
    </View>
  );
}

// Search box. With onPress it is a button that opens the search screen; otherwise it is a live input.
export function SearchField({
  value = '',
  onChangeText,
  onPress,
  placeholder,
}: {
  value?: string;
  onChangeText?: (text: string) => void;
  onPress?: () => void;
  placeholder: string;
}) {
  const t = useTokens();
  const { t: tl, lang } = useLanguage();
  const [focused, setFocused] = useState(false);
  const box = [
    styles.search,
    { backgroundColor: t.backgroundElement, borderColor: focused ? t.primaryText : t.border },
  ];

  if (onPress) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={tl(placeholder)} onPress={onPress} style={box}>
        <Icon name="search" size={20} color={t.textSecondary} />
        <Txt tone="muted">{placeholder}</Txt>
      </Pressable>
    );
  }
  return (
    <View style={box}>
      <Icon name="search" size={20} color={t.textSecondary} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        accessibilityLabel={tl(placeholder)}
        placeholder={tl(placeholder)}
        placeholderTextColor={t.textSecondary}
        autoCapitalize="none"
        returnKeyType="search"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[styles.searchInput, { color: t.text, fontFamily: fontFor(Font.regular, lang) }]}
      />
      {value !== '' ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tl('Clear search')}
          hitSlop={12}
          onPress={() => onChangeText?.('')}>
          <Icon name="close" size={20} color={t.textSecondary} />
        </Pressable>
      ) : null}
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
  const { t: tl, lang } = useLanguage();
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
      <Text style={[typeScale.label, { fontFamily: fontFor(Font.semi, lang, tl(label)), fontSize: compact ? 14 : 13, color: selected ? t.onPrimary : t.text }]}>{tl(label)}</Text>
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
  const { t: tl, lang } = useLanguage();
  const look = {
    primary: { border: t.primaryText, fg: t.primaryText },
    neutral: { border: t.border, fg: t.textSecondary },
    warning: { border: t.accent, fg: t.warningText },
    danger: { border: t.danger, fg: t.danger },
  }[tone];
  return (
    <View style={[styles.pill, { borderColor: look.border }]}>
      <Text style={[typeScale.caption, { fontFamily: fontFor(Font.semi, lang, tl(label)), color: look.fg }]}>{tl(label)}</Text>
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
  const { t: tl } = useLanguage();
  const step = (icon: IconName, next: number, a11y: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tl(a11y)}
      hitSlop={6}
      disabled={next < min || next > max}
      onPress={() => onChange(next)}
      style={[
        styles.stepButton,
        {
          backgroundColor: icon === 'add' ? t.primary : t.backgroundSelected,
          opacity: next < min || next > max ? 0.4 : 1,
        },
      ]}>
      <Icon name={icon} size={18} color={icon === 'add' ? t.onPrimary : t.text} />
    </Pressable>
  );
  return (
    <View style={styles.stepper}>
      {step('remove', value - 1, 'Decrease')}
      <Txt variant="h2" style={styles.stepValue}>
        {value}
      </Txt>
      {step('add', value + 1, 'Increase')}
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
  const { t: tl, lang } = useLanguage();
  return (
    <View style={[styles.segmented, { backgroundColor: t.backgroundSelected, borderColor: t.border }]}>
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
            <Text
              style={[
                typeScale.label,
                { fontFamily: fontFor(Font.semi, lang, tl(option.label)), color: t.text, opacity: selected ? 1 : 0.8 },
              ]}>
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
  icon = 'photo',
  height = 110,
  radius = 12,
}: {
  source?: ImageSourcePropType;
  icon?: IconName; // shown while there is no photo, for example the department's icon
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
        { height, borderRadius: radius, backgroundColor: t.background },
      ]}>
      <Icon name={icon} size={height < 90 ? 28 : height < 160 ? 44 : 88} color={t.primaryText} />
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
      ? { bg: t.warningBackground, border: t.accent, icon: 'warning' as const, fg: t.warningText }
      : { bg: t.backgroundElement, border: t.border, icon: 'info' as const, fg: t.primaryText };
  return (
    <View style={[styles.banner, { backgroundColor: look.bg, borderColor: look.border }]}>
      <Icon name={look.icon} size={20} color={look.fg} />
      <View style={styles.bannerText}>
        {title ? <Txt variant="label">{title}</Txt> : null}
        <Txt variant="small" tone={tone === 'warning' ? 'text' : 'muted'}>
          {children}
        </Txt>
      </View>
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
        { backgroundColor: t.backgroundElement, borderColor: selected ? t.primaryText : t.border },
      ]}>
      <View style={[styles.radioOuter, { borderColor: selected ? t.primaryText : t.textSecondary }]}>
        {selected ? <View style={[styles.radioInner, { backgroundColor: t.primaryText }]} /> : null}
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

// The round tick or cross at the top of a result screen.
export function ResultMark({ ok }: { ok: boolean }) {
  const t = useTokens();
  return (
    <View style={[styles.resultMark, { backgroundColor: ok ? t.success : t.danger }]}>
      <Icon name={ok ? 'check' : 'close'} size={36} color={t.backgroundElement} />
    </View>
  );
}

// A row in a menu card: icon, label, then a count or value and a chevron.
export function LinkRow({
  icon,
  label,
  onPress,
  right,
  trailing = 'chevron',
}: {
  icon: IconName;
  label: string;
  onPress?: () => void;
  right?: ReactNode;
  trailing?: IconName | null;
}) {
  const t = useTokens();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.linkRow, { opacity: pressed ? 0.6 : 1 }]}>
      <Icon name={icon} size={22} color={t.primaryText} />
      <Txt style={styles.linkLabel}>{label}</Txt>
      {right ? <View>{right}</View> : null}
      {trailing ? <Icon name={trailing} size={20} color={t.textSecondary} /> : null}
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
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  appBarSide: { width: 48, justifyContent: 'center' },
  appBarRight: { alignItems: 'flex-end' },
  appBarTitle: { flex: 1, textAlign: 'center' },
  iconButton: { alignItems: 'center', justifyContent: 'center' },
  amountButton: { height: 56, flexDirection: 'row', alignItems: 'center', borderRadius: 28, padding: 4, paddingLeft: 20, gap: 12 },
  amount: { flex: 1, fontSize: 18 },
  amountAction: { height: 48, minWidth: 136, borderRadius: 24, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  amountLabel: { fontSize: 15 },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 20, paddingTop: 20, gap: 14 },
  bubble: { width: 84, alignItems: 'center', gap: 6 },
  bubbleDisc: { width: 56, height: 56, borderRadius: 28, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  bubbleLabel: { textAlign: 'center' },
  button: {
    minHeight: 52,
    flexDirection: 'row',
    gap: 8,
    borderRadius: 26,
    borderWidth: 1,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  field: { gap: 6 },
  fieldRow: { flexDirection: 'row', gap: 8 },
  prefix: {
    height: 52,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    minWidth: 0,
    borderWidth: 1,
    borderRadius: 16,
    outlineStyle: 'solid',
    outlineWidth: 0, // the border shows focus; this hides the browser's own outline
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontFamily: Font.regular,
    fontSize: 16,
  },
  search: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 16,
  },
  searchInput: { flex: 1, fontSize: 16, padding: 0, outlineStyle: 'solid', outlineWidth: 0 },
  chip: {
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipCompact: { height: 32, borderRadius: 16 },
  card: { borderWidth: 1, borderRadius: 20, padding: 16, gap: 8 },
  pill: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: { minWidth: 28, textAlign: 'center' },
  segmented: { flexDirection: 'row', borderRadius: 22, padding: 3, height: 44, borderWidth: 1 },
  segment: { flex: 1, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  placeholder: { width: '100%', alignItems: 'center', justifyContent: 'center' },
  bottomBar: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 12,
  },
  banner: { flexDirection: 'row', borderWidth: 1, borderRadius: 20, padding: 14, gap: 10 },
  bannerText: { flex: 1, gap: 4 },
  resultMark: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  linkRow: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12 },
  linkLabel: { flex: 1 },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 20,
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
