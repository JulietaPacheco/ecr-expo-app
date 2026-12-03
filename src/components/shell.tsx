import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, usePathname } from 'expo-router';
import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Fonts, Radius, Space } from '@/constants/theme';
import { openFeedback } from '@/lib/feedback';
import { IconName, useIsDesktop } from './ui';

type NavItem = { href: string; label: string; short: string; icon: IconName; iconActive: IconName };

export const NAV: NavItem[] = [
  { href: '/', label: 'Inicio', short: 'Inicio', icon: 'home-outline', iconActive: 'home' },
  { href: '/postulaciones', label: 'Postulaciones', short: 'Lista', icon: 'list-outline', iconActive: 'list' },
  { href: '/tablero', label: 'Tablero', short: 'Tablero', icon: 'albums-outline', iconActive: 'albums' },
  { href: '/cvs', label: 'Mis CVs', short: 'CVs', icon: 'document-text-outline', iconActive: 'document-text' },
  { href: '/importar', label: 'Importar', short: 'Importar', icon: 'cloud-download-outline', iconActive: 'cloud-download' },
  { href: '/ajustes', label: 'Ajustes y respaldo', short: 'Ajustes', icon: 'settings-outline', iconActive: 'settings' },
];

function isActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname.startsWith(href);
}

export function Shell({ children }: { children: ReactNode }) {
  const desktop = useIsDesktop();
  const pathname = usePathname();

  if (desktop) {
    return (
      <View style={styles.desktop}>
        <View style={styles.sidebar}>
          <Brand />
          <Pressable
            onPress={() => router.push('/postulacion/editar')}
            style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [styles.newBtn, (hovered || pressed) && { opacity: 0.9 }]}>
            <Ionicons name="add" size={18} color={Colors.accentText} />
            <Text style={styles.newBtnText}>Nueva postulación</Text>
          </Pressable>
          <View style={{ gap: 2, marginTop: Space.md }}>
            {NAV.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Pressable
                  key={item.href}
                  onPress={() => router.navigate(item.href as never)}
                  style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
                    styles.navItem,
                    active && styles.navItemActive,
                    hovered && !active && { backgroundColor: 'rgba(255,255,255,0.05)' },
                  ]}>
                  <Ionicons name={active ? item.iconActive : item.icon} size={19} color={active ? Colors.accent : Colors.sidebarMuted} />
                  <Text style={[styles.navText, active && { color: Colors.sidebarText, fontFamily: Fonts.bodySemi }]}>{item.label}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={{ flex: 1 }} />
          <Pressable
            onPress={openFeedback}
            style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.navItem, hovered && { backgroundColor: 'rgba(255,255,255,0.05)' }, { marginBottom: Space.md }]}>
            <Ionicons name="chatbubble-ellipses-outline" size={19} color={Colors.accent} />
            <Text style={[styles.navText, { color: Colors.sidebarText }]}>Enviar comentarios</Text>
          </Pressable>
          <Text style={styles.sidebarFoot}>Tus datos se guardan solo en este dispositivo.</Text>
        </View>
        <View style={{ flex: 1 }}>{children}</View>
      </View>
    );
  }

  const mobileNav = NAV.filter((n) => n.href !== '/ajustes');
  return (
    <SafeAreaView style={styles.mobile} edges={['top']}>
      <View style={styles.topBar}>
        <Brand compact />
        <View style={{ flex: 1 }} />
        <Pressable onPress={openFeedback} hitSlop={10} accessibilityLabel="Enviar comentarios" style={{ marginRight: 18 }}>
          <Ionicons name="chatbubble-ellipses-outline" size={22} color={Colors.accent} />
        </Pressable>
        <Pressable onPress={() => router.navigate('/ajustes')} hitSlop={10} accessibilityLabel="Ajustes">
          <Ionicons name={isActive(pathname, '/ajustes') ? 'settings' : 'settings-outline'} size={22} color={Colors.sidebarText} />
        </Pressable>
      </View>
      <View style={{ flex: 1 }}>{children}</View>
      <Pressable
        onPress={() => router.push('/postulacion/editar')}
        accessibilityLabel="Nueva postulación"
        style={({ pressed }) => [styles.fab, pressed && { transform: [{ scale: 0.96 }] }]}>
        <Ionicons name="add" size={28} color={Colors.accentText} />
      </Pressable>
      <SafeAreaView edges={['bottom']} style={styles.bottomBar}>
        <View style={styles.bottomInner}>
          {mobileNav.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Pressable key={item.href} onPress={() => router.navigate(item.href as never)} style={styles.tab}>
                <Ionicons name={active ? item.iconActive : item.icon} size={22} color={active ? Colors.primary : Colors.textMuted} />
                <Text style={[styles.tabText, active && { color: Colors.primary, fontFamily: Fonts.bodyBold }]}>{item.short}</Text>
              </Pressable>
            );
          })}
        </View>
      </SafeAreaView>
    </SafeAreaView>
  );
}

function Brand({ compact }: { compact?: boolean }) {
  return (
    <View style={styles.brand}>
      <Image source={require('@/assets/images/icon.png')} style={{ width: compact ? 30 : 38, height: compact ? 30 : 38, borderRadius: 8 }} />
      <View>
        <Text style={[styles.brandTitle, compact && { fontSize: 15 }]}>Postulaciones</Text>
        {!compact && <Text style={styles.brandSub}>by ECR Academy</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  desktop: { flex: 1, flexDirection: 'row', backgroundColor: Colors.bg },
  sidebar: { width: 250, backgroundColor: Colors.sidebar, padding: Space.lg, paddingTop: Space.xl },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandTitle: { fontFamily: Fonts.heading, fontSize: 17, color: Colors.sidebarText },
  brandSub: { fontFamily: Fonts.body, fontSize: 12, color: Colors.sidebarMuted },
  newBtn: {
    marginTop: Space.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.accent,
    borderRadius: Radius.md,
    paddingVertical: 11,
  },
  newBtnText: { fontFamily: Fonts.bodyBold, color: Colors.accentText, fontSize: 14 },
  navItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 12, borderRadius: Radius.sm },
  navItemActive: { backgroundColor: 'rgba(179,175,214,0.16)' },
  navText: { fontFamily: Fonts.body, fontSize: 14, color: Colors.sidebarMuted },
  sidebarFoot: { fontFamily: Fonts.body, fontSize: 11, color: Colors.sidebarMuted, lineHeight: 16 },
  mobile: { flex: 1, backgroundColor: Colors.sidebar },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Space.lg, paddingVertical: Space.md, backgroundColor: Colors.sidebar },
  bottomBar: { backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.border },
  bottomInner: { flexDirection: 'row', paddingTop: 6, paddingBottom: 4 },
  tab: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 4 },
  tabText: { fontFamily: Fonts.body, fontSize: 11, color: Colors.textMuted },
  fab: {
    position: 'absolute',
    right: Space.lg,
    bottom: 92,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
});
