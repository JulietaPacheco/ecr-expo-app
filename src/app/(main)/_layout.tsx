import { Slot } from 'expo-router';

import { Shell } from '@/components/shell';

export default function MainLayout() {
  return (
    <Shell>
      <Slot />
    </Shell>
  );
}
