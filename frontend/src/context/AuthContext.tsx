import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { setAuthToken, setUnauthorizedHandler } from '../api/client';
import { api } from '../api/endpoints';
import { registerForPush, unregisterForPush } from '../notifications/push';
import { setSentryUser } from '../monitoring/sentry';
import type { RegisterInput, User } from '../types';

const TOKEN_KEY = 'auth_token';

interface AuthState {
  user: User | null;
  loading: boolean;
  login: (phone: string, password: string) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  /** Après un changement de mot de passe : le serveur donne un nouveau jeton */
  replaceToken: (token: string) => Promise<void>;
  /** Supprime définitivement le compte puis déconnecte */
  deleteAccount: (password: string) => Promise<void>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => setSentryUser(user?.id ?? null), [user?.id]);

  // Efface la session sur ce téléphone (sans appeler le serveur)
  const clearLocal = useCallback(async () => {
    setAuthToken(null);
    setUser(null);
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  }, []);

  const logout = useCallback(async () => {
    await unregisterForPush();
    setAuthToken(null);
    setUser(null);
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  }, []);

  // Enregistre le token puis charge le profil complet via /api/users/me
  const startSession = useCallback(async (token: string) => {
    setAuthToken(token);
    try {
      const me = await api.me();
      await SecureStore.setItemAsync(TOKEN_KEY, token);
      setUser(me);
      // Activer les notifications qui sonnent (en arrière-plan, sans bloquer la connexion)
      void registerForPush();
    } catch (e) {
      setAuthToken(null);
      throw e;
    }
  }, []);

  // Au démarrage : on recharge la session si un token est enregistré
  useEffect(() => {
    setUnauthorizedHandler(() => {
      void logout();
    });
    (async () => {
      try {
        const token = await SecureStore.getItemAsync(TOKEN_KEY);
        if (token) await startSession(token);
      } catch {
        await logout();
      } finally {
        setLoading(false);
      }
    })();
    return () => setUnauthorizedHandler(null);
  }, [logout, startSession]);

  const value = useMemo<AuthState>(
    () => ({
      user,
      loading,
      logout,
      login: async (phone, password) => {
        const token = await api.login(phone, password);
        if (!token) throw new Error('Le serveur n’a pas renvoyé de jeton de connexion.');
        await startSession(token);
      },
      register: async (input) => {
        // Si le backend ne renvoie pas de token à l'inscription, on se connecte ensuite
        const token = (await api.register(input)) ?? (await api.login(input.phone, input.password));
        if (!token) throw new Error('Compte créé, mais la connexion a échoué. Connecte-toi.');
        await startSession(token);
      },
      refreshUser: async () => setUser(await api.me()),
      replaceToken: async (token) => {
        setAuthToken(token);
        await SecureStore.setItemAsync(TOKEN_KEY, token);
      },
      deleteAccount: async (password) => {
        await api.deleteAccount(password);
        // Le serveur a déjà effacé le jeton push et coupé les sessions
        await clearLocal();
      },
    }),
    [user, loading, logout, startSession, clearLocal]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans <AuthProvider>');
  return ctx;
}
