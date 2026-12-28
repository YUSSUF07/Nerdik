import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';
import { FlagStripe, Logo, Wordmark } from '../components/Brand';

export default function SplashScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.glow} />
      <Logo size={88} />
      <View style={{ height: 28 }} />
      <Wordmark />
      <View style={{ height: 14 }} />
      <FlagStripe width={64} />
      <Text style={styles.tagline}>Voyagez ensemble, partout au Sénégal</Text>
      <ActivityIndicator color={colors.accent} style={styles.loader} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.primaryDark, alignItems: 'center', justifyContent: 'center' },
  glow: {
    position: 'absolute',
    width: 420,
    height: 420,
    borderRadius: 210,
    backgroundColor: colors.primary,
    opacity: 0.55,
    top: '18%',
  },
  tagline: { color: colors.onDarkMuted, marginTop: 16, fontSize: 15 },
  loader: { position: 'absolute', bottom: 80 },
});
