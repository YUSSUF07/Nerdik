import React, { useState } from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { StyleSheet, Text, View } from 'react-native';
import { Button, ErrorBanner, Field } from '../components/ui';
import { AuthLayout } from '../components/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../api/client';
import { normalizeSenegalPhone } from '../utils/format';
import { openLegal } from '../utils/legal';
import { colors, spacing } from '../theme';
import type { AuthStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;
type Errors = Partial<Record<'firstName' | 'lastName' | 'phone' | 'email' | 'password', string>>;

export default function RegisterScreen({ navigation }: Props) {
  const { register } = useAuth();
  const [form, setForm] = useState({ firstName: '', lastName: '', phone: '', email: '', password: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    const phone = normalizeSenegalPhone(form.phone);
    const e: Errors = {};
    if (!form.firstName.trim()) e.firstName = 'Prénom requis';
    if (!form.lastName.trim()) e.lastName = 'Nom requis';
    if (!phone) e.phone = 'Numéro invalide (9 chiffres, ex : 77 123 45 67)';
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Email invalide';
    if (form.password.length < 8) e.password = '8 caractères minimum';
    setErrors(e);
    if (Object.keys(e).length || !phone) return;

    setLoading(true);
    setServerError(null);
    try {
      await register({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        phone,
        email: form.email.trim() || undefined,
        password: form.password,
      });
    } catch (err) {
      setServerError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      compact
      onBack={() => navigation.goBack()}
      title="Créer un compte"
      subtitle="Quelques infos et c'est parti."
    >
      <ErrorBanner message={serverError} />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Field label="Prénom" placeholder="Awa" autoCapitalize="words" value={form.firstName} onChangeText={set('firstName')} error={errors.firstName} />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Nom" placeholder="Diop" autoCapitalize="words" value={form.lastName} onChangeText={set('lastName')} error={errors.lastName} />
        </View>
      </View>
      <Field
        label="Téléphone"
        icon="call-outline"
        prefix="+221"
        placeholder="77 123 45 67"
        keyboardType="phone-pad"
        value={form.phone}
        onChangeText={set('phone')}
        error={errors.phone}
        maxLength={14}
      />
      <Field
        label="Email (facultatif)"
        icon="mail-outline"
        placeholder="awa@exemple.com"
        keyboardType="email-address"
        value={form.email}
        onChangeText={set('email')}
        error={errors.email}
      />
      <Field
        label="Mot de passe"
        icon="lock-closed-outline"
        placeholder="8 caractères minimum"
        secure
        value={form.password}
        onChangeText={set('password')}
        error={errors.password}
      />
      <Text style={legalStyles.text}>
        En créant un compte, tu confirmes avoir 18 ans ou plus et tu acceptes les{' '}
        <Text style={legalStyles.link} onPress={() => openLegal('cgu')}>
          conditions d'utilisation
        </Text>{' '}
        et la{' '}
        <Text style={legalStyles.link} onPress={() => openLegal('confidentialite')}>
          politique de confidentialité
        </Text>
        .
      </Text>
      <Button title="Créer mon compte" icon="checkmark" onPress={submit} loading={loading} />
      <Button title="J'ai déjà un compte" variant="link" onPress={() => navigation.goBack()} />
    </AuthLayout>
  );
}

const legalStyles = StyleSheet.create({
  text: { fontSize: 13, lineHeight: 19, color: colors.muted, marginBottom: spacing.md, textAlign: 'center' },
  link: { color: colors.primary, fontWeight: '700' },
});
