import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, ErrorBanner, Field, Loading, Screen, Stepper } from '../components/ui';
import { api } from '../api/endpoints';
import { errorMessage } from '../api/client';
import { colors, radius, spacing, type } from '../theme';
import { seatsLabel } from '../utils/format';
import type { Vehicle } from '../types';

type Errors = Partial<Record<'brand' | 'model' | 'plateNumber', string>>;

export default function VehiclesScreen() {
  const [vehicles, setVehicles] = useState<Vehicle[] | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ brand: '', model: '', color: '', plateNumber: '' });
  const [seats, setSeats] = useState(5);
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    api
      .myVehicles()
      .then((list) => {
        setVehicles(list);
        if (list.length === 0) setShowForm(true);
      })
      .catch((e) => {
        setServerError(errorMessage(e));
        setVehicles([]);
      });
  }, []);

  const save = async () => {
    const e: Errors = {};
    if (!form.brand.trim()) e.brand = 'Marque requise';
    if (!form.model.trim()) e.model = 'Modèle requis';
    if (!form.plateNumber.trim()) e.plateNumber = 'Immatriculation requise';
    setErrors(e);
    if (Object.keys(e).length) return;

    setSaving(true);
    setServerError(null);
    try {
      const v = await api.addVehicle({
        brand: form.brand.trim(),
        model: form.model.trim(),
        color: form.color.trim() || undefined,
        plateNumber: form.plateNumber.trim().toUpperCase(),
        seats,
      });
      setVehicles((list) => [...(list ?? []), v]);
      setForm({ brand: '', model: '', color: '', plateNumber: '' });
      setShowForm(false);
    } catch (err) {
      setServerError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (vehicles === null) return <Loading />;

  return (
    <Screen>
      <ErrorBanner message={serverError} />

      {vehicles.map((v) => (
        <Card key={v.id} style={styles.vehicle}>
          <View style={styles.icon}>
            <Ionicons name="car-sport" size={26} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>
              {v.brand} {v.model}
            </Text>
            <Text style={styles.meta}>
              {v.color ? `${v.color} · ` : ''}
              {seatsLabel(v.seats)}
            </Text>
          </View>
          <View style={styles.plate}>
            <Text style={styles.plateText}>{v.plateNumber}</Text>
          </View>
        </Card>
      ))}

      {showForm ? (
        <Card>
          <Text style={styles.formTitle}>Nouveau véhicule</Text>
          <Text style={[type.small, { marginBottom: spacing.lg, marginTop: -8 }]}>Ces infos rassurent tes passagers.</Text>
          <Field label="Marque" icon="car-outline" placeholder="Toyota" autoCapitalize="words" value={form.brand} onChangeText={set('brand')} error={errors.brand} />
          <Field label="Modèle" placeholder="Yaris" autoCapitalize="words" value={form.model} onChangeText={set('model')} error={errors.model} />
          <Field label="Couleur (facultatif)" icon="color-palette-outline" placeholder="Grise" autoCapitalize="sentences" value={form.color} onChangeText={set('color')} />
          <Field
            label="Immatriculation"
            icon="barcode-outline"
            placeholder="DK-1234-AB"
            autoCapitalize="characters"
            value={form.plateNumber}
            onChangeText={set('plateNumber')}
            error={errors.plateNumber}
          />
          <View style={{ marginBottom: spacing.sm }}>
            <Stepper label="Places" hint="Conducteur compris" value={seats} onChange={setSeats} min={2} max={9} />
          </View>
          <Button title="Enregistrer le véhicule" icon="checkmark" onPress={save} loading={saving} />
          {vehicles.length > 0 ? <Button title="Annuler" variant="link" onPress={() => setShowForm(false)} /> : null}
        </Card>
      ) : (
        <Button title="Ajouter un véhicule" icon="add" variant="secondary" onPress={() => setShowForm(true)} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  vehicle: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  icon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 17, fontWeight: '800', color: colors.text },
  meta: { fontSize: 14, color: colors.muted, marginTop: 2 },
  plate: {
    borderWidth: 2,
    borderColor: colors.text,
    borderRadius: radius.sm - 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: '#fff',
  },
  plateText: { fontWeight: '800', fontSize: 12, letterSpacing: 0.8, color: colors.text },
  formTitle: { ...type.title, fontSize: 20, marginBottom: spacing.md },
});
