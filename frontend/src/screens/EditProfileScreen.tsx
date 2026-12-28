import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, Card, ErrorBanner, Field, Screen, SectionLabel } from '../components/ui';
import { api } from '../api/endpoints';
import { errorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatPhone } from '../utils/format';
import { spacing, type } from '../theme';
import type { AppStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<AppStackParamList, 'EditProfile'>;

export default function EditProfileScreen({ navigation }: Props) {
  const { user, refreshUser, replaceToken } = useAuth();
  const [firstName, setFirstName] = useState(user?.firstName ?? '');
  const [lastName, setLastName] = useState(user?.lastName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [infoErrors, setInfoErrors] = useState<{ firstName?: string; lastName?: string; email?: string }>({});
  const [infoError, setInfoError] = useState<string | null>(null);
  const [savingInfo, setSavingInfo] = useState(false);

  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [pwErrors, setPwErrors] = useState<{ current?: string; next?: string; confirm?: string }>({});
  const [pwError, setPwError] = useState<string | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  if (!user) return null;

  const saveInfo = async () => {
    const e: typeof infoErrors = {};
    if (!firstName.trim()) e.firstName = 'Prénom requis';
    if (!lastName.trim()) e.lastName = 'Nom requis';
    if (email && !/^\S+@\S+\.\S+$/.test(email)) e.email = 'Email invalide';
    setInfoErrors(e);
    if (Object.keys(e).length) return;
    setSavingInfo(true);
    setInfoError(null);
    try {
      await api.updateProfile({ firstName: firstName.trim(), lastName: lastName.trim(), email: email.trim() || undefined });
      await refreshUser();
      Alert.alert('Profil mis à jour ✅');
      navigation.goBack();
    } catch (err) {
      setInfoError(errorMessage(err));
    } finally {
      setSavingInfo(false);
    }
  };

  const savePassword = async () => {
    const e: typeof pwErrors = {};
    if (!current) e.current = 'Mot de passe actuel requis';
    if (next.length < 8) e.next = '8 caractères minimum';
    if (confirm !== next) e.confirm = 'Les deux mots de passe ne sont pas identiques';
    setPwErrors(e);
    if (Object.keys(e).length) return;
    setSavingPw(true);
    setPwError(null);
    try {
      const res = await api.changePassword(current, next);
      if (res?.token) await replaceToken(res.token);
      setCurrent('');
      setNext('');
      setConfirm('');
      Alert.alert('Mot de passe modifié ✅', 'Tes autres téléphones ont été déconnectés.');
    } catch (err) {
      setPwError(errorMessage(err));
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <Screen bottomInset={false}>
      <SectionLabel>Mes informations</SectionLabel>
      <Card style={{ paddingBottom: spacing.sm }}>
        <ErrorBanner message={infoError} />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Field label="Prénom" autoCapitalize="words" value={firstName} onChangeText={setFirstName} error={infoErrors.firstName} />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Nom" autoCapitalize="words" value={lastName} onChangeText={setLastName} error={infoErrors.lastName} />
          </View>
        </View>
        <Field
          label="Email (facultatif)"
          icon="mail-outline"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          error={infoErrors.email}
        />
        <Field label="Téléphone" icon="call-outline" value={formatPhone(user.phone)} editable={false} />
        <Text style={[type.small, { marginTop: -8, marginBottom: spacing.sm }]}>
          Le numéro sert à te connecter : il ne peut pas être modifié.
        </Text>
        <Button title="Enregistrer" icon="checkmark" onPress={saveInfo} loading={savingInfo} />
      </Card>

      <SectionLabel>Mot de passe</SectionLabel>
      <Card style={{ paddingBottom: spacing.sm }}>
        <ErrorBanner message={pwError} />
        <Field label="Mot de passe actuel" icon="lock-closed-outline" secure value={current} onChangeText={setCurrent} error={pwErrors.current} />
        <Field label="Nouveau mot de passe" icon="key-outline" secure placeholder="8 caractères minimum" value={next} onChangeText={setNext} error={pwErrors.next} />
        <Field label="Confirmer" icon="key-outline" secure value={confirm} onChangeText={setConfirm} error={pwErrors.confirm} />
        <Button title="Changer le mot de passe" variant="secondary" onPress={savePassword} loading={savingPw} />
      </Card>
    </Screen>
  );
}
