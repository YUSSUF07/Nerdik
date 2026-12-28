import React from 'react';
import { ActionSheetIOS, Alert, Platform, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../api/endpoints';
import { errorMessage } from '../api/client';
import { navigationRef } from '../navigation/ref';
import { colors } from '../theme';

/** Demande confirmation puis bloque l'utilisateur. */
export function confirmBlock(userId: number, name: string, onDone?: () => void) {
  const first = name.split(' ')[0];
  Alert.alert(
    `Bloquer ${first} ?`,
    `Tu ne verras plus ses trajets et vous ne pourrez plus réserver l'un chez l'autre. ${first} ne sera pas prévenu.`,
    [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Bloquer',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.blockUser(userId);
            Alert.alert(`${first} est bloqué`, 'Tu peux le débloquer depuis Profil → Utilisateurs bloqués.');
            onDone?.();
          } catch (e) {
            Alert.alert('Oups', errorMessage(e));
          }
        },
      },
    ]
  );
}

/** Bouton « ⋯ » : Signaler ou Bloquer une personne. */
export function UserActions({
  userId,
  name,
  tripId,
  onBlocked,
}: {
  userId: number;
  name: string;
  tripId?: number;
  onBlocked?: () => void;
}) {
  const first = name.split(' ')[0];

  const report = () => {
    if (navigationRef.isReady()) navigationRef.navigate('Report', { userId, name, tripId });
  };
  const block = () => confirmBlock(userId, name, onBlocked);

  const open = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          title: first,
          options: ['Annuler', `Signaler ${first}`, `Bloquer ${first}`],
          cancelButtonIndex: 0,
          destructiveButtonIndex: [1, 2],
        },
        (i) => {
          if (i === 1) report();
          if (i === 2) block();
        }
      );
    } else {
      Alert.alert(first, undefined, [
        { text: `Signaler ${first}`, onPress: report },
        { text: `Bloquer ${first}`, style: 'destructive', onPress: block },
        { text: 'Annuler', style: 'cancel' },
      ]);
    }
  };

  return (
    <Pressable onPress={open} hitSlop={10} style={styles.btn} accessibilityLabel={`Signaler ou bloquer ${first}`}>
      <Ionicons name="ellipsis-horizontal" size={18} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.input,
  },
});
