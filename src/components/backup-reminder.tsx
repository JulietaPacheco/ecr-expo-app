import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Fonts, Radius } from '@/constants/theme';
import { BACKUP_REMINDER_DAYS, daysWithoutBackup, exportBackup } from '@/lib/backup';
import { daysFrom } from '@/lib/dates';
import { useStore } from '@/store/useStore';
import { Icon } from './icon';
import { Body, Button, Muted, notify, Row, useIsDesktop } from './ui';

/** Discreet banner shown when the user hasn't exported a backup in a while. */
export function BackupReminder() {
  // Subscribe so the banner reacts to exports and snoozes.
  useStore((s) => s.lastExportAt);
  useStore((s) => s.applications.length);
  const snoozedUntil = useStore((s) => s.backupSnoozedUntil);
  const snooze = useStore((s) => s.snoozeBackupReminder);
  const desktop = useIsDesktop();

  const days = daysWithoutBackup();
  const snoozed = (daysFrom(snoozedUntil) ?? -1) > 0;
  if (days === null || days <= BACKUP_REMINDER_DAYS || snoozed) return null;

  const neverExported = !useStore.getState().lastExportAt;

  return (
    <View style={[styles.box, !desktop && { flexDirection: 'column', alignItems: 'stretch' }]}>
      <Row style={{ flex: 1, alignItems: 'flex-start' }}>
        <Icon name="shield" size={20} color="#A36A00" />
        <View style={{ flex: 1, gap: 2 }}>
          <Body style={{ fontFamily: Fonts.bodySemi, fontSize: 14 }}>
            {neverExported ? 'Todavía no hiciste un respaldo de tus datos' : `Hace ${days} días que no hacés un respaldo`}
          </Body>
          <Muted style={{ fontSize: 13 }}>Tus datos viven solo en este dispositivo. Exportalos para no perderlos.</Muted>
        </View>
      </Row>
      <Row>
        <Button small variant="ghost" title="Más tarde" onPress={() => snooze(7)} />
        <Button
          small
          title="Exportar ahora"
          icon="download"
          onPress={async () => {
            try {
              await exportBackup();
            } catch (e) {
              notify('No se pudo exportar', String(e));
              router.navigate('/ajustes');
            }
          }}
        />
      </Row>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#F2DFA6',
    backgroundColor: '#FFFBEE',
  },
});
