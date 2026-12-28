import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Avatar } from './TripCard';
import { api } from '../api/endpoints';
import { errorMessage } from '../api/client';
import { colors, radius, shadow, spacing } from '../theme';
import type { Booking } from '../types';

/**
 * Montré au passager quand le trajet a démarré :
 * « C'est bien [Prénom] au volant ? » avec la photo du profil.
 */
export function DriverCheckCard({ booking, onAnswered }: { booking: Booking; onAnswered: (b: Booking) => void }) {
  const [sending, setSending] = useState(false);
  const name = booking.driverName ?? 'le conducteur';
  const first = name.split(' ')[0];
  const car = [booking.vehicle?.brand, booking.vehicle?.model, booking.vehicle?.color].filter(Boolean).join(' · ');

  const answer = async (confirmed: boolean) => {
    setSending(true);
    try {
      const updated = await api.driverCheck(booking.id, confirmed);
      onAnswered(updated);
      if (confirmed) {
        Alert.alert('Merci 👍', 'Bon voyage !');
      } else {
        Alert.alert(
          'Signalement envoyé',
          `Le compte de ${first} est suspendu le temps de la vérification. Si tu te sens en danger, demande à descendre dans un lieu sûr et appelle le 17.`
        );
      }
    } catch (e) {
      Alert.alert('Oups', errorMessage(e));
    } finally {
      setSending(false);
    }
  };

  const notHim = () =>
    Alert.alert(
      `Ce n'est pas ${first} ?`,
      "Le compte sera suspendu et notre équipe vérifiera. N'utilise ce bouton que si la personne au volant n'est vraiment pas celle de la photo.",
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Signaler', style: 'destructive', onPress: () => answer(false) },
      ]
    );

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Ionicons name="shield-checkmark" size={18} color={colors.primaryDark} />
        <Text style={styles.headText}>Vérification au départ</Text>
      </View>
      <View style={{ alignItems: 'center', marginVertical: spacing.md }}>
        <Avatar name={name} size={120} photoUrl={booking.driverPhotoUrl} />
        <Text style={styles.question}>{`C'est bien ${first} au volant ?`}</Text>
        {car ? <Text style={styles.car}>{car}</Text> : null}
        {booking.vehicle?.plate ? (
          <View style={styles.plate}>
            <Text style={styles.plateText}>{booking.vehicle.plate}</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.row}>
        <Pressable disabled={sending} onPress={notHim} style={[styles.btn, { backgroundColor: colors.redSoft }]}>
          <Ionicons name="close" size={20} color={colors.red} />
          <Text style={[styles.btnText, { color: colors.red }]}>Non</Text>
        </Pressable>
        <Pressable disabled={sending} onPress={() => answer(true)} style={[styles.btn, { backgroundColor: colors.primary }]}>
          <Ionicons name="checkmark" size={20} color="#fff" />
          <Text style={[styles.btnText, { color: '#fff' }]}>Oui, c'est lui</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** Après la réponse : petit rappel de ce qui a été répondu. */
export function DriverCheckDone({ confirmed }: { confirmed: boolean }) {
  return (
    <View style={[styles.done, !confirmed && { backgroundColor: colors.redSoft }]}>
      <Ionicons name={confirmed ? 'shield-checkmark' : 'alert-circle'} size={18} color={confirmed ? colors.primary : colors.red} />
      <Text style={[styles.doneText, !confirmed && { color: colors.red }]}>
        {confirmed ? 'Tu as confirmé ton conducteur' : 'Tu as signalé ce conducteur'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 2,
    borderColor: colors.accent,
    ...shadow.card,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'center',
    backgroundColor: colors.accent,
    paddingHorizontal: 12,
    height: 30,
    borderRadius: radius.pill,
  },
  headText: { fontWeight: '800', color: colors.primaryDark, fontSize: 13 },
  question: { fontSize: 22, fontWeight: '800', color: colors.text, marginTop: spacing.md, textAlign: 'center', letterSpacing: -0.4 },
  car: { fontSize: 15, color: colors.muted, marginTop: 4, fontWeight: '600' },
  plate: {
    marginTop: spacing.sm,
    borderWidth: 2,
    borderColor: colors.text,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 3,
    backgroundColor: '#fff',
  },
  plateText: { fontSize: 17, fontWeight: '800', letterSpacing: 1.5, color: '#111' },
  row: { flexDirection: 'row', gap: spacing.sm },
  btn: { flex: 1, height: 52, borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  btnText: { fontWeight: '800', fontSize: 16 },
  done: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  doneText: { fontWeight: '700', color: colors.primary, fontSize: 15 },
});
