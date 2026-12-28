import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, Card, Chips, ErrorBanner, Field, Screen, SectionLabel, ToggleRow } from '../components/ui';
import { api } from '../api/endpoints';
import { errorMessage } from '../api/client';
import { colors, spacing, type } from '../theme';
import type { ReportReason } from '../types';
import type { AppStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<AppStackParamList, 'Report'>;

const REASONS: { label: string; value: ReportReason }[] = [
  { label: 'Comportement', value: 'COMPORTEMENT' },
  { label: 'Conduite dangereuse', value: 'CONDUITE_DANGEREUSE' },
  { label: 'Arnaque', value: 'ARNAQUE' },
  { label: 'Faux profil', value: 'FAUX_PROFIL' },
  { label: 'Ne s’est pas présenté', value: 'ABSENT' },
  { label: 'Autre', value: 'AUTRE' },
];

export default function ReportScreen({ route, navigation }: Props) {
  const { userId, name, tripId } = route.params;
  const first = name.split(' ')[0];
  const [reason, setReason] = useState<ReportReason>('COMPORTEMENT');
  const [details, setDetails] = useState('');
  const [alsoBlock, setAlsoBlock] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async () => {
    setSending(true);
    setError(null);
    try {
      const res = await api.reportUser(userId, {
        reason,
        details: details.trim() || undefined,
        tripId,
        alsoBlock,
      });
      Alert.alert('Signalement envoyé', res?.message ?? 'Merci, notre équipe va examiner ce signalement.');
      navigation.goBack();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSending(false);
    }
  };

  return (
    <Screen bottomInset={false}>
      <Text style={[type.body, { color: colors.muted, marginBottom: spacing.md }]}>
        {`Que s'est-il passé avec ${first} ? Ton signalement reste confidentiel : ${first} ne saura pas qui l'a signalé.`}
      </Text>
      <ErrorBanner message={error} />
      <SectionLabel>Motif</SectionLabel>
      <Chips options={REASONS} value={reason} onChange={setReason} />
      <View style={{ height: spacing.lg }} />
      <Field
        label="Détails (facultatif)"
        placeholder="Explique en quelques mots…"
        multiline
        maxLength={1000}
        value={details}
        onChangeText={setDetails}
        autoCapitalize="sentences"
      />
      <Card style={{ marginBottom: spacing.lg }}>
        <ToggleRow
          label={`Bloquer ${first} aussi`}
          hint="Vous ne verrez plus vos trajets respectifs."
          value={alsoBlock}
          onChange={setAlsoBlock}
        />
      </Card>
      <Text style={[type.small, { marginBottom: spacing.md }]}>
        En cas de danger immédiat, appelle la police (17) ou la gendarmerie (800 00 20 20).
      </Text>
      <Button title="Envoyer le signalement" icon="flag-outline" variant="danger" onPress={send} loading={sending} />
    </Screen>
  );
}
