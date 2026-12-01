import { LibreBaskerville_700Bold } from '@expo-google-fonts/libre-baskerville';
import { OpenSans_400Regular, OpenSans_600SemiBold, OpenSans_700Bold, useFonts } from '@expo-google-fonts/open-sans';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { Colors, Fonts } from '@/constants/theme';
import { useStore } from '@/store/useStore';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    LibreBaskerville_700Bold,
    OpenSans_400Regular,
    OpenSans_600SemiBold,
    OpenSans_700Bold,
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
