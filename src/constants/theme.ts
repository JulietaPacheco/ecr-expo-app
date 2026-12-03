import { Platform } from 'react-native';

/** ECR Academy brand palette */
export const Brand = {
  purple: '#44344D',
  purpleDark: '#2D2235',
  purpleDeep: '#221A28',
  yellow: '#F5C638',
  lilac: '#B3AFD6',
  beige: '#D4C5B5',
  cream: '#F6F3EF',
  white: '#FFFFFF',
};

export const Colors = {
  bg: '#F6F3EF',
  surface: '#FFFFFF',
  surfaceAlt: '#EFEAF4',
  lilacBorder: '#B3AFD6',
  border: '#E3DCE8',
  text: '#2D2235',
  textMuted: '#6E6276',
  primary: Brand.purple,
  primaryText: '#FFFFFF',
  accent: Brand.yellow,
  accentText: '#2D2235',
  danger: '#C2413B',
  success: '#2E8B57',
  sidebar: Brand.purpleDark,
  sidebarText: '#EDE6F2',
  sidebarMuted: '#A99CB3',
};

/** On web, add system fallbacks so text never drops to the browser default (Times). */
const withFallback = (name: string, fallback: string) =>
  Platform.OS === 'web' ? `${name}, ${fallback}` : name;
const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

export const Fonts = {
  heading: withFallback('LibreBaskerville_700Bold', 'Georgia, "Times New Roman", serif'),
  body: withFallback('OpenSans_400Regular', SANS),
  bodySemi: withFallback('OpenSans_600SemiBold', SANS),
  bodyBold: withFallback('OpenSans_700Bold', SANS),
};

export const Radius = { sm: 8, md: 12, lg: 16, pill: 999 };
export const Space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const DESKTOP_BREAKPOINT = 900;
export const MAX_CONTENT = 1200;

export const shadow = Platform.select({
  web: { boxShadow: '0 1px 3px rgba(45,34,53,0.08), 0 4px 16px rgba(45,34,53,0.05)' } as object,
  default: {
    shadowColor: '#2D2235',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
});
