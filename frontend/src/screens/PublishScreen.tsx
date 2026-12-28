import React, { useCallback, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { askForProfilePhoto } from '../photo/takeProfilePhoto';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Button,
  Card,
  DateField,
  EmptyState,
  ErrorBanner,
  Field,
  Loading,
  Screen,
  ScreenTitle,
  SectionLabel,
  SelectField,
  Stepper,
  ToggleRow,
} from '../components/ui';
import { api } from '../api/endpoints';
import { errorMessage } from '../api/client';
import { CITIES, toLocalDateTime } from '../utils/format';
import { colors, spacing } from '../theme';
import type { Vehicle } from '../types';
import type { AppStackParamList, TabParamList } from '../navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, 'Publish'>,
  NativeStackScreenProps<AppStackParamList>
>;

const cityOptions = CITIES.map((c) => ({ label: c, value: c }));

function inOneHour() {
  const d = new Date();
  d.setHours(d.getHours() + 1, 0, 0, 0);
  return d;
}

type Errors = Partial<Record<'vehicle' | 'from' | 'to' | 'price' | 'date', string>>;

export default function PublishScreen({ navigation }: Props) {
  const { user, refreshUser } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[] | null>(null);
  const [vehicleId, setVehicleId] = useState<number | null>(null);
  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const [date, setDate] = useState(inOneHour);
  const [time, setTime] = useState(inOneHour);
  const [price, setPrice] = useState('');
  const [seats, setSeats] = useState(1);
  const [description, setDescription] = useState('');
  const [validateEach, setValidateEach] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Recharge les véhicules à chaque fois qu'on revient sur l'onglet
  useFocusEffect(
    useCallback(() => {
      api
        .myVehicles()
        .then((list) => {
          setVehicles(list);
          setVehicleId((id) => (id && list.some((v) => v.id === id) ? id : list[0]?.id ?? null));
        })
        .catch((e) => {
          setServerError(errorMessage(e));
          setVehicles((v) => v ?? []);
        });
    }, [])
  );

  if (vehicles === null) return <Loading />;

  // Photo du visage obligatoire avant de conduire des passagers
  if (user?.suspended || !user?.photoUrl) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <ScreenTitle subtitle="Conducteur" title="Publier un trajet" />
        <Screen>
          {user?.suspended ? (
            <EmptyState
              icon="alert-circle-outline"
              title="Compte conducteur suspendu"
              subtitle="Un passager a signalé une autre personne au volant. Tu pourras publier à nouveau après vérification. Contacte le support si c'est une erreur."
            />
          ) : (
            <>
              <EmptyState
                icon="camera-outline"
                title="Ajoute ta photo"
                subtitle="Les passagers doivent pouvoir te reconnaître. Prends une photo nette de ton visage : elle sera montrée sur tes trajets."
              />
              <Button title="Prendre ma photo" icon="camera" onPress={() => askForProfilePhoto(() => void refreshUser())} />
            </>
          )}
        </Screen>
      </View>
    );
  }

  if (vehicles.length === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <ScreenTitle subtitle="Conducteur" title="Publier un trajet" />
        <Screen>
          <ErrorBanner message={serverError} />
          <EmptyState
            icon="car-sport-outline"
            title="Ajoute d'abord ton véhicule"
            subtitle="Indique la voiture que tu vas conduire, puis publie ton premier trajet en 30 secondes."
          />
          <Button title="Ajouter un véhicule" icon="add" onPress={() => navigation.navigate('Vehicles')} />
        </Screen>
      </View>
    );
  }

  const vehicle = vehicles.find((v) => v.id === vehicleId) ?? null;
  const maxSeats = Math.max(1, (vehicle?.seats ?? 5) - 1); // le conducteur occupe une place
  const vehicleOptions = vehicles.map((v) => ({ label: `${v.brand} ${v.model} · ${v.plateNumber}`, value: v.id }));

  const reset = () => {
    setFrom(null);
    setTo(null);
    setPrice('');
    setDescription('');
    setErrors({});
  };

  const submit = async () => {
    const departure = new Date(date);
    departure.setHours(time.getHours(), time.getMinutes(), 0, 0);
    const amount = Number(price.replace(/\s/g, ''));

    const e: Errors = {};
    if (!vehicleId) e.vehicle = 'Choisis un véhicule';
    if (!from) e.from = 'Choisis une ville de départ';
    if (!to) e.to = "Choisis une ville d'arrivée";
    if (from && to && from === to) e.to = "L'arrivée doit être différente du départ";
    if (!Number.isFinite(amount) || amount < 500) e.price = 'Prix invalide (minimum 500 FCFA)';
    if (departure.getTime() < Date.now()) e.date = 'Le départ doit être dans le futur';
    setErrors(e);
    if (Object.keys(e).length || !from || !to || !vehicleId) return;

    setLoading(true);
    setServerError(null);
    try {
      await api.publishTrip({
        vehicleId,
        from,
        to,
        departureAt: toLocalDateTime(departure),
        price: amount,
        seats: Math.min(seats, maxSeats),
        description: description.trim() || undefined,
        autoAccept: !validateEach,
      });
      Alert.alert('Trajet publié', `${from} → ${to} est maintenant visible par les passagers.`);
      reset();
    } catch (err) {
      setServerError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenTitle subtitle="Conducteur" title="Publier un trajet" />
      <Screen>
        <ErrorBanner message={serverError} />

        <SectionLabel>Itinéraire</SectionLabel>
        <Card>
          <View style={styles.routeBox}>
            <View style={styles.rail}>
              <View style={styles.dotFrom} />
              <View style={styles.railLine} />
              <View style={styles.dotTo} />
            </View>
            <View style={{ flex: 1 }}>
              <SelectField bare label="Départ" placeholder="Ville de départ" value={from} options={cityOptions} onChange={setFrom} />
              <View style={styles.sep} />
              <SelectField bare label="Arrivée" placeholder="Destination" value={to} options={cityOptions} onChange={setTo} />
            </View>
          </View>
          {errors.from || errors.to ? <Text style={styles.error}>{errors.from ?? errors.to}</Text> : null}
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
          {errors.date ? <Text style={[styles.error, { marginTop: -8, marginBottom: 12 }]}>{errors.date}</Text> : null}
        </Card>

        <SectionLabel>Détails</SectionLabel>
        <Card style={{ paddingBottom: 0 }}>
          <SelectField
            label="Véhicule"
            icon="car-sport-outline"
            value={vehicleId}
            options={vehicleOptions}
            onChange={setVehicleId}
            error={errors.vehicle}
          />
          <Field
            label="Prix par place"
            icon="cash-outline"
            placeholder="3000"
            keyboardType="number-pad"
            value={price}
            onChangeText={setPrice}
            error={errors.price}
          />
          <View style={{ marginBottom: spacing.lg }}>
            <Stepper
              label="Places offertes"
              hint={`Max ${maxSeats} avec ce véhicule`}
              value={Math.min(seats, maxSeats)}
              onChange={setSeats}
              min={1}
              max={maxSeats}
            />
          </View>
          <ToggleRow
            label="Valider chaque réservation"
            hint={validateEach ? 'Tu acceptes ou refuses chaque passager.' : 'Les passagers sont confirmés tout de suite.'}
            value={validateEach}
            onChange={setValidateEach}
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

        <Button title="Publier le trajet" icon="paper-plane" variant="accent" onPress={submit} loading={loading} />
        <Button title="Gérer mes véhicules" variant="link" onPress={() => navigation.navigate('Vehicles')} />
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  routeBox: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  rail: { alignItems: 'center', alignSelf: 'stretch', paddingVertical: 26 },
  dotFrom: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.primary },
  dotTo: { width: 12, height: 12, borderRadius: 6, borderWidth: 3, borderColor: colors.primary },
  railLine: { flex: 1, width: 2, backgroundColor: colors.border, marginVertical: 4 },
  sep: { height: 1, backgroundColor: colors.border },
  error: { color: colors.red, fontSize: 13, fontWeight: '500' },
});
