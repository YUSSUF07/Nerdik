import React, { useState } from 'react';
import { Pressable, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors } from '../theme';
import { Button, ErrorBanner, Field } from '../components/ui';
import { AuthLayout } from '../components/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../api/client';
import { normalizeSenegalPhone } from '../utils/format';
import type { AuthStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export default function LoginScreen({ navigation }: Props) {
  const { login } = useAuth();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ phone?: string; password?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    const normalized = normalizeSenegalPhone(phone);
    const e: typeof errors = {};
    if (!normalized) e.phone = 'Numéro invalide (9 chiffres, ex : 77 123 45 67)';
    if (!password) e.password = 'Mot de passe requis';
    setErrors(e);
    if (Object.keys(e).length || !normalized) return;

    setLoading(true);
    setServerError(null);
    try {
      await login(normalized, password);
    } catch (err) {
      setServerError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Bon retour 👋" subtitle="Connecte-toi pour trouver ou proposer un trajet.">
      <ErrorBanner message={serverError} />
      <Field
        label="Téléphone"
        icon="call-outline"
        prefix="+221"
        placeholder="77 123 45 67"
        keyboardType="phone-pad"
        value={phone}
        onChangeText={setPhone}
        error={errors.phone}
        maxLength={14}
      />
      <Field
        label="Mot de passe"
        icon="lock-closed-outline"
        secure
        placeholder="••••••••"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        onSubmitEditing={submit}
      />
      <Pressable onPress={() => navigation.navigate('ForgotPassword', { phone })} hitSlop={8} style={{ alignSelf: 'flex-end', marginTop: -6 }}>
        <Text style={{ color: colors.primary, fontWeight: '600', fontSize: 14 }}>Mot de passe oublié ?</Text>
      </Pressable>
      <Button title="Se connecter" icon="arrow-forward" onPress={submit} loading={loading} />
      <Button title="Pas encore de compte ? S'inscrire" variant="link" onPress={() => navigation.navigate('Register')} />
    </AuthLayout>
  );
}
