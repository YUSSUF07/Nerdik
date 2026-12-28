import React, { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { colors, radius, shadow, spacing, type } from '../theme';
import { formatDate, toLocalDateTime } from '../utils/format';

type IconName = keyof typeof Ionicons.glyphMap;

/* ---------- Conteneur d'écran (défilement + clavier) ---------- */
export function Screen({
  children,
  scroll = true,
  bottomInset = true,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  bottomInset?: boolean;
}) {
  const content = scroll ? (
    <ScrollView
      contentContainerStyle={[styles.screenContent, bottomInset && { paddingBottom: 120 }]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.screenContent, { flex: 1 }]}>{children}</View>
  );
  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}
    >
      {content}
    </KeyboardAvoidingView>
  );
}

/* ---------- Grand titre en haut des onglets ---------- */
export function ScreenTitle({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.titleRow, { paddingTop: insets.top + spacing.lg }]}>
      <View style={{ flex: 1 }}>
        {subtitle ? <Text style={styles.titleSub}>{subtitle}</Text> : null}
        <Text style={type.display}>{title}</Text>
      </View>
      {right}
    </View>
  );
}

export function SectionLabel({ children }: { children: string }) {
  return <Text style={styles.section}>{children.toUpperCase()}</Text>;
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle | ViewStyle[] }) {
  return <View style={[styles.card, style as ViewStyle]}>{children}</View>;
}

/* ---------- Bouton ---------- */
export function Button({
  title,
  onPress,
  loading,
  disabled,
  icon,
  variant = 'primary',
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  icon?: IconName;
  variant?: 'primary' | 'accent' | 'secondary' | 'danger' | 'link';
}) {
  if (variant === 'link') {
    return (
      <Pressable onPress={onPress} hitSlop={10} style={{ alignSelf: 'center', padding: spacing.md }}>
        <Text style={styles.link}>{title}</Text>
      </Pressable>
    );
  }
  const v = {
    primary: { bg: colors.primary, fg: '#fff' },
    accent: { bg: colors.accent, fg: colors.primaryDark },
    secondary: { bg: colors.primarySoft, fg: colors.primary },
    danger: { bg: colors.redSoft, fg: colors.red },
  }[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: v.bg, opacity: disabled ? 0.45 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={20} color={v.fg} /> : null}
          <Text style={[styles.buttonText, { color: v.fg }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

/* ---------- Champ texte (style rempli) ---------- */
export function Field({
  label,
  error,
  prefix,
  icon,
  secure,
  ...props
}: TextInputProps & { label: string; error?: string; prefix?: string; icon?: IconName; secure?: boolean }) {
  const [hidden, setHidden] = useState(true);
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View
        style={[
          styles.inputRow,
          props.multiline && { minHeight: 96, alignItems: 'flex-start', paddingTop: 4 },
          focused && styles.inputFocused,
          error ? styles.inputError : null,
        ]}
      >
        {icon ? <Ionicons name={icon} size={20} color={focused ? colors.primary : colors.faint} /> : null}
        {prefix ? <Text style={styles.prefix}>{prefix}</Text> : null}
        <TextInput
          autoCapitalize="none"
          {...props}
          style={[styles.input, props.multiline && { textAlignVertical: 'top' }]}
          placeholderTextColor={colors.faint}
          secureTextEntry={secure && hidden}
          onFocus={(e) => {
            setFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            props.onBlur?.(e);
          }}
        />
        {secure ? (
          <Pressable onPress={() => setHidden((h) => !h)} hitSlop={10}>
            <Ionicons name={hidden ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

/* ---------- Liste déroulante (feuille du bas) ---------- */
export function SelectField<T extends string | number>({
  label,
  value,
  options,
  onChange,
  placeholder = 'Choisir…',
  icon,
  error,
  bare,
}: {
  label: string;
  value: T | null;
  options: { label: string; value: T }[];
  onChange: (v: T) => void;
  placeholder?: string;
  icon?: IconName;
  error?: string;
  bare?: boolean; // sans fond (utilisé dans la carte de recherche)
}) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const selected = options.find((o) => o.value === value);
  return (
    <View style={bare ? null : styles.field}>
      {bare ? null : <Text style={styles.label}>{label}</Text>}
      <Pressable
        onPress={() => setOpen(true)}
        style={[bare ? styles.bareRow : styles.inputRow, error && !bare ? styles.inputError : null]}
      >
        {icon ? <Ionicons name={icon} size={20} color={selected ? colors.primary : colors.faint} /> : null}
        <View style={{ flex: 1 }}>
          {bare ? <Text style={styles.bareLabel}>{label}</Text> : null}
          <Text
            style={[bare ? styles.bareValue : styles.input, { color: selected ? colors.text : colors.faint }]}
            numberOfLines={1}
          >
            {selected ? selected.label : placeholder}
          </Text>
        </View>
        {bare ? null : <Ionicons name="chevron-down" size={18} color={colors.muted} />}
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
          <View style={styles.handle} />
          <Text style={styles.sheetTitle}>{label}</Text>
          <FlatList
            data={options}
            keyExtractor={(o) => String(o.value)}
            renderItem={({ item }) => {
              const active = item.value === value;
              return (
                <Pressable
                  style={({ pressed }) => [styles.option, (active || pressed) && { backgroundColor: colors.primarySoft }]}
                  onPress={() => {
                    onChange(item.value);
                    setOpen(false);
                  }}
                >
                  <Text style={[styles.optionText, active && { color: colors.primary, fontWeight: '700' }]}>
                    {item.label}
                  </Text>
                  {active ? <Ionicons name="checkmark-circle" size={22} color={colors.primary} /> : null}
                </Pressable>
              );
            }}
          />
        </View>
      </Modal>
    </View>
  );
}

/* ---------- Date / heure ---------- */
export function DateField({
  label,
  value,
  onChange,
  mode = 'date',
  minimumDate,
}: {
  label: string;
  value: Date;
  onChange: (d: Date) => void;
  mode?: 'date' | 'time';
  minimumDate?: Date;
}) {
  const [show, setShow] = useState(false);
  const icon: IconName = mode === 'date' ? 'calendar-outline' : 'time-outline';
  const handle = (e: DateTimePickerEvent, d?: Date) => {
    setShow(false);
    if (e.type === 'set' && d) onChange(d);
  };

  if (Platform.OS === 'ios') {
    return (
      <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>
        <View style={styles.inputRow}>
          <Ionicons name={icon} size={20} color={colors.primary} />
          <View style={{ flex: 1 }} />
          <DateTimePicker
            value={value}
            mode={mode}
            display="compact"
            locale="fr-FR"
            accentColor={colors.primary}
            minimumDate={minimumDate}
            onChange={(_, d) => d && onChange(d)}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Pressable onPress={() => setShow(true)} style={styles.inputRow}>
        <Ionicons name={icon} size={20} color={colors.primary} />
        <Text style={styles.input}>{mode === 'date' ? formatDate(value) : toLocalDateTime(value).slice(11, 16)}</Text>
      </Pressable>
      {show ? <DateTimePicker value={value} mode={mode} is24Hour minimumDate={minimumDate} onChange={handle} /> : null}
    </View>
  );
}

/* ---------- Compteur − 1 + ---------- */
export function Stepper({
  label,
  value,
  onChange,
  min = 1,
  max = 4,
  hint,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  hint?: string;
}) {
  const btn = (icon: IconName, next: number, disabled: boolean) => (
    <Pressable
      onPress={() => onChange(next)}
      disabled={disabled}
      hitSlop={6}
      style={({ pressed }) => [styles.stepBtn, disabled && { opacity: 0.3 }, pressed && { backgroundColor: colors.primary }]}
    >
      {({ pressed }) => <Ionicons name={icon} size={20} color={pressed ? '#fff' : colors.primary} />}
    </Pressable>
  );
  return (
    <View style={styles.stepper}>
      <View style={{ flex: 1 }}>
        <Text style={type.heading}>{label}</Text>
        {hint ? <Text style={[type.small, { marginTop: 2 }]}>{hint}</Text> : null}
      </View>
      {btn('remove', value - 1, value <= min)}
      <Text style={styles.stepValue}>{value}</Text>
      {btn('add', value + 1, value >= max)}
    </View>
  );
}

/* ---------- Pastilles de choix ---------- */
export function Chips<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { label: string; value: T; icon?: IconName }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.chips}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable key={String(o.value)} onPress={() => onChange(o.value)} style={[styles.chip, active && styles.chipActive]}>
            {o.icon ? <Ionicons name={o.icon} size={16} color={active ? '#fff' : colors.text} /> : null}
            <Text style={[styles.chipText, active && { color: '#fff' }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ---------- Interrupteur avec titre et explication ---------- */
export function ToggleRow({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <View style={styles.toggle}>
      <View style={{ flex: 1 }}>
        <Text style={type.heading}>{label}</Text>
        {hint ? <Text style={[type.small, { marginTop: 2, lineHeight: 18 }]}>{hint}</Text> : null}
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.primary, false: colors.border }} />
    </View>
  );
}

/* ---------- Badge de statut ---------- */
export function Badge({ label, color, bg }: { label: string; color: string; bg: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <View style={[styles.badgeDot, { backgroundColor: color }]} />
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  );
}

/* ---------- États ---------- */
export function Loading() {
  return (
    <View style={[styles.center, { backgroundColor: colors.background, flex: 1 }]}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}

export function EmptyState({ icon, title, subtitle }: { icon: IconName; title: string; subtitle?: string }) {
  return (
    <View style={styles.center}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={36} color={colors.primary} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {subtitle ? <Text style={styles.emptySubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

export function ErrorBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <View style={styles.errorBanner}>
      <Ionicons name="alert-circle" size={20} color={colors.red} />
      <Text style={styles.errorBannerText}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  screenContent: { padding: spacing.lg },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    backgroundColor: colors.background,
  },
  titleSub: { ...type.small, fontWeight: '600', marginBottom: 2 },
  section: { ...type.label, fontSize: 12, letterSpacing: 1, marginTop: spacing.lg, marginBottom: spacing.sm, marginLeft: 4 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadow.card,
  },
  button: {
    height: 56,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    marginTop: spacing.md,
  },
  buttonText: { fontSize: 17, fontWeight: '700', letterSpacing: -0.2 },
  link: { color: colors.primary, fontSize: 15, fontWeight: '700' },
  field: { marginBottom: spacing.lg },
  label: { ...type.label, marginBottom: 8 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.5,
    borderColor: 'transparent',
    borderRadius: radius.md,
    backgroundColor: colors.input,
    paddingHorizontal: spacing.lg,
    minHeight: 56,
  },
  inputFocused: { borderColor: colors.primary, backgroundColor: '#fff' },
  inputError: { borderColor: colors.red, backgroundColor: colors.redSoft },
  prefix: { fontSize: 16, color: colors.text, fontWeight: '700' },
  input: { flex: 1, fontSize: 16, color: colors.text, paddingVertical: 14 },
  error: { color: colors.red, fontSize: 13, marginTop: 6, marginLeft: 4, fontWeight: '500' },
  bareRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12 },
  bareLabel: { ...type.label, fontSize: 12 },
  bareValue: { fontSize: 18, fontWeight: '700', marginTop: 2, letterSpacing: -0.2 },
  backdrop: { flex: 1, backgroundColor: 'rgba(8,20,14,0.45)' },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    maxHeight: '70%',
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.border, marginBottom: spacing.md },
  sheetTitle: { ...type.title, fontSize: 22, paddingHorizontal: spacing.md, marginBottom: spacing.md },
  option: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
  },
  optionText: { fontSize: 17, color: colors.text },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
  stepBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1.5,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: { fontSize: 22, fontWeight: '800', minWidth: 26, textAlign: 'center', color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm, marginBottom: spacing.md },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.input,
  },
  chipActive: { backgroundColor: colors.primary },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.text },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    height: 26,
    borderRadius: radius.pill,
  },
  badgeDot: { width: 7, height: 7, borderRadius: 4 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  center: { alignItems: 'center', justifyContent: 'center', padding: spacing.xl, minHeight: 320 },
  emptyIcon: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { ...type.heading, marginTop: spacing.lg, textAlign: 'center' },
  emptySubtitle: { ...type.small, fontSize: 15, marginTop: 6, textAlign: 'center', lineHeight: 21 },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.redSoft,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  errorBannerText: { color: colors.red, flex: 1, fontSize: 14, fontWeight: '500', lineHeight: 19 },
});
