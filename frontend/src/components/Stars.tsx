import React from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';

/** Étoiles en lecture seule (note de 0 à 5, demi-étoiles comprises) */
export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 2 }}>
      {[1, 2, 3, 4, 5].map((i) => {
        const name = value >= i ? 'star' : value >= i - 0.5 ? 'star-half' : 'star-outline';
        return <Ionicons key={i} name={name} size={size} color={colors.accent} />;
      })}
    </View>
  );
}

/** Étoiles à toucher pour choisir une note */
export function StarPicker({ value, onChange, size = 40 }: { value: number; onChange: (n: number) => void; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center' }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Pressable key={i} onPress={() => onChange(i)} hitSlop={4}>
          <Ionicons name={value >= i ? 'star' : 'star-outline'} size={size} color={value >= i ? colors.accent : colors.faint} />
        </Pressable>
      ))}
    </View>
  );
}
