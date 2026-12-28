import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, ErrorBanner, Field } from '../components/ui';
import { AuthLayout } from '../components/AuthLayout';
import { api } from '../api/endpoints';
import { errorMessage } from '../api/client';
import { formatPhone, normalizeSenegalPhone } from '../utils/format';
import { colors, radius, spacing } from '../theme';
import type { AuthStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList, 'ForgotPassword'>;

/*
 * Étape 1 : saisir son numéro -> le serveur envoie un code par SMS
 * Étape 2 : saisir le code + le nouveau mot de passe
 */
export default function ForgotPasswordScreen({ navigation, route }: Props) {
  const [step, setStep] = useState<1 | 2>(1);
  const [phone, setPhone] = useState(route.params?.phone ?? '');
  const [normalized, setNormalized] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Partial<Record<'phone' | 'code' | 'password' | 'confirm', string>>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const sendCode = async () => {
    const n = normalizeSenegalPhone(phone);
    if (!n) return setErrors({ phone: 'Numéro invalide (9 chiffres, ex : 77 123 45 67)' });
    setErrors({});
    setServerError(null);
    setLoading(true);
    try {
      await api.forgotPassword(n);
      setNormalized(n);
      setStep(2);
    } catch (e) {
      setServerError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  const reset = async () => {
    const e: typeof errors = {};
    if (!/^\d{6}$/.test(code)) e.code = 'Le code contient 6 chiffres';
    if (password.length < 8) e.password = '8 caractères minimum';
    if (confirm !== password) e.confirm = 'Les deux mots de passe ne sont pas identiques';
    setErrors(e);
    if (Object.keys(e).length || !normalized) return;

    setServerError(null);
    setLoading(true);
    try {
      await api.resetPassword(normalized, code, password);
      Alert.alert('Mot de passe modifié ✅', 'Tu peux maintenant te connecter avec ton nouveau mot de passe.');
      navigation.navigate('Login');
    } catch (err) {
      setServerError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (step === 1) {
    return (
      <AuthLayout
        compact
        onBack={() => navigation.goBack()}
        title="Mot de passe oublié"
        subtitle="Entre ton numéro : on t'envoie un code par SMS pour choisir un nouveau mot de passe."
      >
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
          onSubmitEditing={sendCode}
        />
        <Button title="Recevoir le code" icon="chatbox-ellipses-outline" onPress={sendCode} loading={loading} />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      compact
      onBack={() => setStep(1)}
      title="Nouveau mot de passe"
      subtitle={`Si ce numéro est inscrit, un code a été envoyé au ${formatPhone(normalized ?? '')}.`}
    >
      <ErrorBanner message={serverError} />
      <Field
        label="Code reçu par SMS"
        icon="keypad-outline"
        placeholder="123456"
        keyboardType="number-pad"
        maxLength={6}
        value={code}
        onChangeText={(t) => setCode(t.replace(/\D/g, ''))}
        error={errors.code}
      />
      <Field
        label="Nouveau mot de passe"
        icon="lock-closed-outline"
        placeholder="8 caractères minimum"
        secure
        value={password}
        onChangeText={setPassword}
        error={errors.password}
      />
      <Field
        label="Confirmer le mot de passe"
        icon="lock-closed-outline"
        secure
        value={confirm}
        onChangeText={setConfirm}
        error={errors.confirm}
        onSubmitEditing={reset}
      />
      <Button title="Changer mon mot de passe" icon="checkmark" onPress={reset} loading={loading} />
      <View style={styles.hint}>
        <Text style={styles.hintText}>Pas reçu de SMS ? Attends une minute, puis</Text>
        <Button title="renvoyer un code" variant="link" onPress={sendCode} />
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  hint: { alignItems: 'center', marginTop: spacing.sm, backgroundColor: colors.input, borderRadius: radius.md, paddingTop: spacing.md },
  hintText: { color: colors.muted, fontSize: 14 },
});
