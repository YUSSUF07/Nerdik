import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';

/** Logo : pastille jaune avec voiture + bande vert/jaune/rouge */
export function Logo({ size = 64 }: { size?: number }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size * 0.32,
          backgroundColor: colors.accent,
          alignItems: 'center',
          justifyContent: 'center',
          transform: [{ rotate: '-6deg' }],
        }}
      >
        <Ionicons name="car-sport" size={size * 0.56} color={colors.primaryDark} />
      </View>
    </View>
  );
}

export function FlagStripe({ width = 54 }: { width?: number }) {
  return (
    <View style={[styles.stripe, { width }]}>
      <View style={{ flex: 1, backgroundColor: '#00853F' }} />
      <View style={{ flex: 1, backgroundColor: '#FDEF42' }} />
      <View style={{ flex: 1, backgroundColor: '#E31B23' }} />
    </View>
  );
}

export function Wordmark({ light = true }: { light?: boolean }) {
  return (
    <Text style={[styles.word, { color: light ? '#fff' : colors.text }]}>
      Covoiturage<Text style={{ color: colors.accent }}> Sénégal</Text>
    </Text>
  );
}

const styles = StyleSheet.create({
  stripe: { flexDirection: 'row', height: 5, borderRadius: 3, overflow: 'hidden' },
  word: { fontSize: 26, fontWeight: '800', letterSpacing: -0.6 },
});
