import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, Card, Chips, ErrorBanner, Field, Screen } from '../components/ui';
import { Avatar } from '../components/TripCard';
import { StarPicker } from '../components/Stars';
import { api } from '../api/endpoints';
import { errorMessage } from '../api/client';
import { colors, spacing, type } from '../theme';
import type { AppStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<AppStackParamList, 'Review'>;

const LABELS = ['', 'Très mauvais', 'Décevant', 'Correct', 'Bien', 'Excellent'];
const QUICK = ['Ponctuel', 'Sympathique', 'Conduite prudente', 'Véhicule propre', 'Je recommande'];

export default function ReviewScreen({ route, navigation }: Props) {
  const { tripId, reviewedUserId, name, subtitle } = route.params;
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [quick, setQuick] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const addQuick = (q: string) => {
    setQuick(q);
    setComment((c) => (c.includes(q) ? c : c ? `${c.trim()} · ${q}` : q));
  };

  const submit = async () => {
    if (rating === 0) return setError('Choisis une note de 1 à 5 étoiles.');
    setError(null);
    setSaving(true);
    try {
      await api.createReview({ tripId, reviewedUserId, rating, comment: comment.trim() || undefined });
      Alert.alert('Merci ! 🙏', 'Ton avis aide toute la communauté à voyager en confiance.');
      navigation.goBack();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen bottomInset={false}>
      <ErrorBanner message={error} />
      <Card style={styles.head}>
        <Avatar name={name} size={72} />
        <Text style={[type.title, { marginTop: spacing.md }]}>{name}</Text>
        <Text style={type.small}>{subtitle}</Text>
        <View style={{ marginTop: spacing.xl }}>
          <StarPicker value={rating} onChange={setRating} />
        </View>
        <Text style={styles.label}>{rating ? LABELS[rating] : 'Touche une étoile'}</Text>
      </Card>

      <Card style={{ paddingBottom: 0 }}>
        <Text style={[type.heading, { marginBottom: spacing.md }]}>Ce qui t'a plu</Text>
        <Chips options={QUICK.map((q) => ({ label: q, value: q }))} value={quick} onChange={addQuick} />
        <View style={{ height: spacing.lg }} />
        <Field
          label="Commentaire (facultatif)"
          placeholder="Raconte en quelques mots…"
          value={comment}
          onChangeText={setComment}
          multiline
          autoCapitalize="sentences"
          maxLength={500}
        />
      </Card>

      <Button title="Publier mon avis" icon="star" variant="accent" onPress={submit} loading={saving} disabled={rating === 0} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: 'center', paddingVertical: spacing.xl },
  label: { marginTop: spacing.md, fontSize: 16, fontWeight: '700', color: colors.primary },
});
