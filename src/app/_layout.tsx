import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { Colors, Fonts } from '@/constants/theme';
import { useStore } from '@/store/useStore';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    // Bundled from assets/fonts (not node_modules) so the static web build
    // ships them in a folder every host publishes.
    LibreBaskerville_700Bold: require('@/assets/fonts/LibreBaskerville_700Bold.ttf'),
    OpenSans_400Regular: require('@/assets/fonts/OpenSans_400Regular.ttf'),
    OpenSans_600SemiBold: require('@/assets/fonts/OpenSans_600SemiBold.ttf'),
    OpenSans_700Bold: require('@/assets/fonts/OpenSans_700Bold.ttf'),
  });
  const hydrated = useStore((s) => s.hydrated);
  const ready = (fontsLoaded || !!fontError) && hydrated;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: Colors.sidebar },
          headerTintColor: Colors.sidebarText,
          headerTitleStyle: { fontFamily: Fonts.heading, fontSize: 17 },
          contentStyle: { backgroundColor: Colors.bg },
          headerBackButtonDisplayMode: 'minimal',
        }}>
        <Stack.Screen name="(main)" options={{ headerShown: false, title: 'Postulaciones' }} />
        <Stack.Screen name="postulacion/[id]" options={{ title: 'Postulación' }} />
        <Stack.Screen name="postulacion/editar" options={{ title: 'Postulación', presentation: 'modal' }} />
        <Stack.Screen name="cv/editar" options={{ title: 'CV', presentation: 'modal' }} />
      </Stack>
    </>
  );
}
