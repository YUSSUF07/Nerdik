import React from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, spacing, type } from '../theme';
import { FlagStripe, Logo, Wordmark } from './Brand';

/** Mise en page connexion / inscription : bandeau vert sombre + feuille blanche. */
export function AuthLayout({
  title,
  subtitle,
  compact,
  onBack,
  children,
}: {
  onBack?: () => void;
  title: string;
  subtitle: string;
  compact?: boolean;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.primaryDark }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={[styles.hero, { paddingTop: insets.top + (compact ? 56 : 40) }]}>
          <View style={styles.circle} />
          {onBack ? (
            <Pressable onPress={onBack} hitSlop={10} style={[styles.back, { top: insets.top + 8 }]}>
              <Ionicons name="chevron-back" size={24} color="#fff" />
            </Pressable>
          ) : null}
          {compact ? null : (
            <>
              <Logo size={64} />
              <View style={{ height: 20 }} />
            </>
          )}
          <Wordmark />
          <View style={{ height: 10 }} />
          <FlagStripe />
        </View>
        <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.xl }]}>
          <Text style={type.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
          {children}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', paddingBottom: 44, overflow: 'hidden' },
  circle: {
    position: 'absolute',
    width: 360,
    height: 360,
    borderRadius: 180,
    backgroundColor: colors.primary,
    opacity: 0.5,
    top: -120,
    right: -140,
  },
  back: {
    position: 'absolute',
    left: spacing.lg,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheet: {
    flex: 1,
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
  },
  subtitle: { ...type.small, fontSize: 15, marginTop: 4, marginBottom: spacing.xl },
});
