import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, Card, DateField, ErrorBanner, Field, Loading, Screen, SectionLabel, ToggleRow } from '../components/ui';
import { RouteLine } from '../components/TripCard';
import { api } from '../api/endpoints';
import { errorMessage } from '../api/client';
import { parseLocalDate, toLocalDateTime } from '../utils/format';
import { colors, spacing, type } from '../theme';
import type { Trip } from '../types';
import type { AppStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<AppStackParamList, 'EditTrip'>;

export default function EditTripScreen({ route, navigation }: Props) {
  const { tripId } = route.params;
  const [trip, setTrip] = useState<Trip | null>(null);
  const [date, setDate] = useState(new Date());
  const [time, setTime] = useState(new Date());
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [autoAccept, setAutoAccept] = useState(true);
  const [errors, setErrors] = useState<{ price?: string; date?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .getTrip(tripId)
      .then((t) => {
        setTrip(t);
        const d = parseLocalDate(t.departureAt);
        setDate(d);
        setTime(d);
        setPrice(String(Math.round(t.price)));
        setDescription(t.description ?? '');
        setAutoAccept(t.autoAccept);
      })
      .catch((e) => setServerError(errorMessage(e)));
  }, [tripId]);

  if (!trip && !serverError) return <Loading />;

  const save = async () => {
    const departure = new Date(date);
    departure.setHours(time.getHours(), time.getMinutes(), 0, 0);
    const amount = Number(price.replace(/\s/g, ''));
    const e: typeof errors = {};
    if (!Number.isFinite(amount) || amount < 500) e.price = 'Prix invalide (minimum 500 FCFA)';
    if (departure.getTime() < Date.now()) e.date = 'Le départ doit être dans le futur';
    setErrors(e);
    if (Object.keys(e).length) return;

    setSaving(true);
    setServerError(null);
    try {
      await api.updateTrip(tripId, {
        departureAt: toLocalDateTime(departure),
        price: amount,
        description: description.trim() || undefined,
        autoAccept,
      });
      Alert.alert('Trajet modifié', 'Les passagers déjà inscrits ont été prévenus si l’heure ou le prix a changé.');
      navigation.goBack();
    } catch (err) {
      setServerError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen bottomInset={false}>
      <ErrorBanner message={serverError} />
      {trip ? (
        <>
          <Card>
            <RouteLine from={trip.from} to={trip.to} big />
            <Text style={[type.small, { marginTop: spacing.md }]}>
              Pour changer de ville ou de véhicule, annule ce trajet et publies-en un nouveau.
            </Text>
          </Card>

          <SectionLabel>Départ</SectionLabel>
          <Card style={{ paddingBottom: 0 }}>
            <View style={{ flexDirection: 'row', gap: spacing.md }}>
              <View style={{ flex: 1 }}>
                <DateField label="Date" value={date} onChange={setDate} minimumDate={new Date()} />
              </View>
              <View style={{ flex: 1 }}>
                <DateField label="Heure" value={time} onChange={setTime} mode="time" />
              </View>
            </View>
            {errors.date ? <Text style={styles.error}>{errors.date}</Text> : null}
          </Card>

          <SectionLabel>Détails</SectionLabel>
          <Card style={{ paddingBottom: 0 }}>
            <Field
              label="Prix par place (FCFA)"
              icon="cash-outline"
              keyboardType="number-pad"
              value={price}
              onChangeText={setPrice}
              error={errors.price}
            />
            <ToggleRow
              label="Valider chaque réservation"
              hint="Tu acceptes ou refuses chaque passager avant qu'il soit confirmé."
              value={!autoAccept}
              onChange={(v) => setAutoAccept(!v)}
            />
            <Field
              label="Infos pour les passagers (facultatif)"
              placeholder="Point de rendez-vous, bagages, arrêts…"
              value={description}
              onChangeText={setDescription}
              multiline
              autoCapitalize="sentences"
            />
          </Card>

          <Button title="Enregistrer les modifications" icon="checkmark" onPress={save} loading={saving} />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  error: { color: colors.red, fontSize: 13, fontWeight: '500', marginTop: -8, marginBottom: 12 },
});
