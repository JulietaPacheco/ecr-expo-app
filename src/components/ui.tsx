import { Ionicons } from '@expo/vector-icons';
import { ComponentProps, ReactNode } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TextStyle,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native';

import { STATUS } from '@/constants/catalog';
import { Colors, DESKTOP_BREAKPOINT, Fonts, MAX_CONTENT, Radius, shadow, Space } from '@/constants/theme';
import type { Status } from '@/types';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function useIsDesktop() {
  const { width } = useWindowDimensions();
  return width >= DESKTOP_BREAKPOINT;
}

/* ---------------- Layout ---------------- */

export function Screen({
  children,
  scroll = true,
  style,
}: {
  children: ReactNode;
  scroll?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const desktop = useIsDesktop();
  const inner = (
    <View style={[styles.screenInner, { padding: desktop ? Space.xxl : Space.lg }, style]}>{children}</View>
  );
  if (!scroll) return <View style={styles.screen}>{inner}</View>;
  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingBottom: Space.xxl * 2 }} keyboardShouldPersistTaps="handled">
      {inner}
    </ScrollView>
  );
}

export function PageHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  const desktop = useIsDesktop();
  return (
    <View style={[styles.pageHeader, !desktop && { flexDirection: 'column', alignItems: 'stretch' }]}>
      <View style={{ flex: desktop ? 1 : undefined, gap: 4 }}>
        <H1>{title}</H1>
        {subtitle ? <Muted>{subtitle}</Muted> : null}
      </View>
      {right ? <View style={styles.row}>{right}</View> : null}
    </View>
  );
}

export function Row({ children, style, wrap }: { children: ReactNode; style?: StyleProp<ViewStyle>; wrap?: boolean }) {
  return <View style={[styles.row, wrap && { flexWrap: 'wrap' }, style]}>{children}</View>;
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
          styles.card,
          hovered && { borderColor: Colors.lilacBorder },
          pressed && { opacity: 0.85 },
          style,
        ]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

/* ---------------- Text ---------------- */

export function H1({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.h1, style]}>{children}</Text>;
}
export function H2({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.h2, style]}>{children}</Text>;
}
export function Body({ children, style, numberOfLines }: { children: ReactNode; style?: StyleProp<TextStyle>; numberOfLines?: number }) {
  return (
    <Text style={[styles.body, style]} numberOfLines={numberOfLines}>
      {children}
    </Text>
  );
}
export function Muted({ children, style, numberOfLines }: { children: ReactNode; style?: StyleProp<TextStyle>; numberOfLines?: number }) {
  return (
    <Text style={[styles.muted, style]} numberOfLines={numberOfLines}>
      {children}
    </Text>
  );
}
export function Label({ children }: { children: ReactNode }) {
  return <Text style={styles.label}>{children}</Text>;
}

/* ---------------- Controls ---------------- */

type ButtonVariant = 'primary' | 'accent' | 'ghost' | 'danger' | 'outline';

export function Button({
  title,
  onPress,
  icon,
  variant = 'primary',
  disabled,
  small,
  style,
}: {
  title: string;
  onPress: () => void;
  icon?: IconName;
  variant?: ButtonVariant;
  disabled?: boolean;
  small?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const v = buttonVariants[variant];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.button,
        small && styles.buttonSmall,
        { backgroundColor: v.bg, borderColor: v.border },
        hovered && !disabled && { opacity: 0.9 },
        pressed && { opacity: 0.75 },
        disabled && { opacity: 0.45 },
        style,
      ]}>
      {icon ? <Ionicons name={icon} size={small ? 15 : 17} color={v.fg} /> : null}
      <Text style={[styles.buttonText, small && { fontSize: 13 }, { color: v.fg }]}>{title}</Text>
    </Pressable>
  );
}

const buttonVariants: Record<ButtonVariant, { bg: string; fg: string; border: string }> = {
  primary: { bg: Colors.primary, fg: Colors.primaryText, border: Colors.primary },
  accent: { bg: Colors.accent, fg: Colors.accentText, border: Colors.accent },
  ghost: { bg: 'transparent', fg: Colors.primary, border: 'transparent' },
  outline: { bg: Colors.surface, fg: Colors.primary, border: Colors.border },
  danger: { bg: Colors.surface, fg: Colors.danger, border: '#EBC9C7' },
};

export function IconButton({ icon, onPress, label, color = Colors.textMuted }: { icon: IconName; onPress: () => void; label: string; color?: string }) {
  return (
    <Pressable
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.iconButton, pressed && { opacity: 0.6 }]}>
      <Ionicons name={icon} size={18} color={color} />
    </Pressable>
  );
}

export function Field({
  label,
  hint,
  error,
  style,
  ...props
}: TextInputProps & { label?: string; hint?: string; error?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ gap: 6 }, style]}>
      {label ? <Label>{label}</Label> : null}
      <TextInput
        placeholderTextColor="#A69CAD"
        {...props}
        style={[styles.input, props.multiline && { minHeight: 96, textAlignVertical: 'top' }, error && { borderColor: Colors.danger }]}
      />
      {error ? <Text style={[styles.muted, { color: Colors.danger }]}>{error}</Text> : hint ? <Muted style={{ fontSize: 12 }}>{hint}</Muted> : null}
    </View>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  color,
  bg,
  icon,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  color?: string;
  bg?: string;
  icon?: IconName;
}) {
  const fg = selected ? color ?? Colors.primaryText : Colors.text;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        selected && { backgroundColor: bg ?? Colors.primary, borderColor: color ?? Colors.primary },
        pressed && { opacity: 0.7 },
      ]}>
      {icon ? <Ionicons name={icon} size={14} color={fg} /> : null}
      <Text style={[styles.chipText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function ChipSelect<T extends string | number>({
  label,
  options,
  value,
  onChange,
  allowEmpty,
}: {
  label?: string;
  options: { value: T; label: string; color?: string; bg?: string }[];
  value?: T;
  onChange: (v: T | undefined) => void;
  allowEmpty?: boolean;
}) {
  return (
    <View style={{ gap: 6 }}>
      {label ? <Label>{label}</Label> : null}
      <Row wrap style={{ gap: 6 }}>
        {options.map((o) => (
          <Chip
            key={String(o.value)}
            label={o.label}
            selected={value === o.value}
            color={o.color}
            bg={o.bg}
            onPress={() => onChange(allowEmpty && value === o.value ? undefined : o.value)}
          />
        ))}
      </Row>
    </View>
  );
}

export function StatusBadge({ status, small }: { status: Status; small?: boolean }) {
  const s = STATUS[status];
  return (
    <View style={[styles.badge, { backgroundColor: s.bg }, small && { paddingVertical: 2, paddingHorizontal: 8 }]}>
      <View style={[styles.dot, { backgroundColor: s.color }]} />
      <Text style={[styles.badgeText, { color: s.color }, small && { fontSize: 11 }]}>{s.label}</Text>
    </View>
  );
}

export function Empty({ icon, title, text, action }: { icon: IconName; title: string; text?: string; action?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={28} color={Colors.primary} />
      </View>
      <H2 style={{ textAlign: 'center' }}>{title}</H2>
      {text ? <Muted style={{ textAlign: 'center', maxWidth: 420 }}>{text}</Muted> : null}
      {action}
    </View>
  );
}

export function Divider() {
  return <View style={{ height: 1, backgroundColor: Colors.border, marginVertical: Space.md }} />;
}

/* ---------------- Dialog helpers ---------------- */

export function confirmAction(title: string, message: string, onConfirm: () => void, confirmText = 'Eliminar') {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancelar', style: 'cancel' },
    { text: confirmText, style: 'destructive', onPress: onConfirm },
  ]);
}

export function notify(title: string, message?: string) {
  if (Platform.OS === 'web') {
    window.alert(message ? `${title}\n\n${message}` : title);
    return;
  }
  Alert.alert(title, message);
}

/* ---------------- Styles ---------------- */

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.bg },
  screenInner: { width: '100%', maxWidth: MAX_CONTENT, alignSelf: 'center', gap: Space.lg },
  pageHeader: { flexDirection: 'row', alignItems: 'flex-end', gap: Space.md, marginBottom: Space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Space.lg,
    gap: Space.sm,
    ...shadow,
  },
  h1: { fontFamily: Fonts.heading, fontSize: 26, color: Colors.text, letterSpacing: 0.2 },
  h2: { fontFamily: Fonts.heading, fontSize: 18, color: Colors.text },
  body: { fontFamily: Fonts.body, fontSize: 15, color: Colors.text, lineHeight: 21 },
  muted: { fontFamily: Fonts.body, fontSize: 14, color: Colors.textMuted, lineHeight: 20 },
  label: { fontFamily: Fonts.bodySemi, fontSize: 13, color: Colors.text },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  buttonSmall: { paddingVertical: 7, paddingHorizontal: 12, borderRadius: Radius.sm },
  buttonText: { fontFamily: Fonts.bodyBold, fontSize: 14 },
  iconButton: { padding: 6, borderRadius: Radius.sm },
  input: {
    fontFamily: Fonts.body,
    fontSize: 15,
    color: Colors.text,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 12 : 10,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  chipText: { fontFamily: Fonts.bodySemi, fontSize: 13 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4, paddingHorizontal: 10, borderRadius: Radius.pill, alignSelf: 'flex-start' },
  dot: { width: 7, height: 7, borderRadius: 4 },
  badgeText: { fontFamily: Fonts.bodySemi, fontSize: 12 },
  empty: { alignItems: 'center', gap: Space.md, paddingVertical: Space.xxl * 1.5, paddingHorizontal: Space.lg },
  emptyIcon: { width: 60, height: 60, borderRadius: 30, backgroundColor: Colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
});
