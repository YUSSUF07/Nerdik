// Identité visuelle : vert forêt profond + jaune du drapeau, fond chaud.

export const colors = {
  primary: '#0E4D35', // vert forêt (boutons, accents)
  primaryDark: '#08311F', // fonds sombres (hero, splash)
  primarySoft: '#E3EFE8', // pastilles, avatars
  accent: '#FFC629', // jaune Sénégal (prix, étoiles, détails)
  accentSoft: '#FFF4D1',
  red: '#D64933',
  redSoft: '#FCE9E5',
  orange: '#C98A00',
  orangeSoft: '#FFF4D1',

  background: '#F6F4EF',
  card: '#FFFFFF',
  input: '#F0EEE8',
  text: '#101612',
  muted: '#6F7872',
  faint: '#A9B0AB',
  border: '#E7E4DC',
  onDark: '#FFFFFF',
  onDarkMuted: 'rgba(255,255,255,0.68)',
};

export const radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 };
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const type = {
  display: { fontSize: 32, fontWeight: '800' as const, letterSpacing: -0.8, color: colors.text },
  title: { fontSize: 24, fontWeight: '800' as const, letterSpacing: -0.5, color: colors.text },
  heading: { fontSize: 18, fontWeight: '700' as const, letterSpacing: -0.2, color: colors.text },
  body: { fontSize: 16, color: colors.text },
  label: { fontSize: 13, fontWeight: '600' as const, color: colors.muted, letterSpacing: 0.2 },
  small: { fontSize: 13, color: colors.muted },
};

export const shadow = {
  card: {
    shadowColor: '#0B2318',
    shadowOpacity: 0.07,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  float: {
    shadowColor: '#0B2318',
    shadowOpacity: 0.16,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
};
