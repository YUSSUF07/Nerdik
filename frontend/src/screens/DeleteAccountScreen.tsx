import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, ErrorBanner, Field, Screen } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../api/client';
import { colors, spacing, type } from '../theme';

const ITEMS = [
  'Tes trajets à venir sont annulés et tes passagers sont prévenus.',
  'Tes réservations en cours sont annulées.',
  'Ton nom, ton numéro, ton email et tes véhicules sont effacés.',
  'Tes trajets passés et avis restent visibles sous le nom « Utilisateur supprimé ».',
  'Cette action est définitive.',
];

export default function DeleteAccountScreen() {
  const { deleteAccount } = useAuth();
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    if (!password) {
      setError('Entre ton mot de passe pour confirmer.');
      return;
    }
    Alert.alert('Supprimer définitivement ?', 'Ton compte et tes données seront effacés. Impossible de revenir en arrière.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          setLoading(true);
          setError(null);
          try {
            await deleteAccount(password);
            // La déconnexion ramène automatiquement à l'écran de connexion
          } catch (e) {
            setError(errorMessage(e));
            setLoading(false);
          }
        },
      },
    ]);
  };

  return (
    <Screen bottomInset={false}>
      <View style={styles.icon}>
        <Ionicons name="trash-outline" size={30} color={colors.red} />
      </View>
      <Text style={styles.title}>Supprimer mon compte</Text>
      <Card style={{ marginVertical: spacing.lg }}>
        {ITEMS.map((t) => (
          <View key={t} style={styles.item}>
            <Ionicons name="ellipse" size={6} color={colors.muted} style={{ marginTop: 8 }} />
            <Text style={[type.body, { flex: 1 }]}>{t}</Text>
          </View>
        ))}
      </Card>
      <ErrorBanner message={error} />
      <Field label="Mot de passe" icon="lock-closed-outline" placeholder="Ton mot de passe" secure value={password} onChangeText={setPassword} />
      <Button title="Supprimer définitivement" icon="trash-outline" variant="danger" onPress={submit} loading={loading} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  icon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.redSoft,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: spacing.md,
  },
  title: { fontSize: 22, fontWeight: '800', color: colors.text, textAlign: 'center', marginTop: spacing.md },
  item: { flexDirection: 'row', gap: 10, paddingVertical: 5 },
});
