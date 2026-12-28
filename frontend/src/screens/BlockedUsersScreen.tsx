import React, { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Card, EmptyState, ErrorBanner, Loading, Screen } from '../components/ui';
import { Avatar } from '../components/TripCard';
import { api } from '../api/endpoints';
import { errorMessage } from '../api/client';
import { colors, spacing } from '../theme';
import type { BlockedUser } from '../types';

export default function BlockedUsersScreen() {
  const [list, setList] = useState<BlockedUser[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    api
      .blockedUsers()
      .then(setList)
      .catch((e) => setError(errorMessage(e)));
  }, []);
  useFocusEffect(load);

  const unblock = (u: BlockedUser) =>
    Alert.alert(`Débloquer ${u.firstName} ?`, 'Vous pourrez de nouveau voir vos trajets respectifs.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Débloquer',
        onPress: async () => {
          try {
            await api.unblockUser(u.userId);
            load();
          } catch (e) {
            setError(errorMessage(e));
          }
        },
      },
    ]);

  if (!list && !error) return <Loading />;

  return (
    <Screen bottomInset={false}>
      <ErrorBanner message={error} />
      {list && list.length === 0 ? (
        <EmptyState icon="shield-checkmark-outline" title="Personne n'est bloqué" subtitle="Tu peux bloquer quelqu'un depuis la page d'un trajet (bouton ⋯)." />
      ) : (
        <Card style={{ paddingVertical: 4 }}>
          {(list ?? []).map((u, i) => {
            const name = `${u.firstName} ${u.lastName}`;
            return (
              <View key={u.userId} style={[styles.row, i < (list?.length ?? 0) - 1 && styles.border]}>
                <Avatar name={name} size={40} />
                <Text style={styles.name} numberOfLines={1}>
                  {name}
                </Text>
                <Pressable onPress={() => unblock(u)} hitSlop={8} style={styles.btn}>
                  <Text style={styles.btnText}>Débloquer</Text>
                </Pressable>
              </View>
            );
          })}
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 12 },
  border: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  name: { flex: 1, fontSize: 16, fontWeight: '600', color: colors.text },
  btn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: colors.primarySoft },
  btnText: { color: colors.primary, fontWeight: '700' },
});
