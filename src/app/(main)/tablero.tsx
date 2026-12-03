import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CompanyAvatar, FollowUpTag } from '@/components/application-card';
import { Chip, Muted, PageHeader, Row, useIsDesktop } from '@/components/ui';
import { BOARD_COLUMNS, STATUS } from '@/constants/catalog';
import { Colors, Fonts, Radius, shadow, Space } from '@/constants/theme';
import { useStore } from '@/store/useStore';
import type { Application, Status } from '@/types';

export default function Board() {
  const apps = useStore((s) => s.applications);
  const setStatus = useStore((s) => s.setStatus);
  const desktop = useIsDesktop();
  const [mobileCol, setMobileCol] = useState<Status>('postulada');

  const move = (a: Application, dir: -1 | 1) => {
    const idx = BOARD_COLUMNS.indexOf(a.status);
    const next = BOARD_COLUMNS[idx + dir];
    if (next) setStatus(a.id, next);
  };

  const column = (s: Status, width?: number) => {
    const items = apps.filter((a) => a.status === s || (s === 'oferta' && a.status === 'aceptada') || (s === 'rechazada' && a.status === 'retirada'));
    return (
      <View key={s} style={[styles.column, width ? { width } : { flex: 1 }]}>
        <Row style={styles.colHeader}>
          <View style={[styles.dot, { backgroundColor: STATUS[s].color }]} />
          <Text style={styles.colTitle}>{STATUS[s].label}</Text>
          <Text style={styles.colCount}>{items.length}</Text>
        </Row>
        <View style={{ gap: 8 }}>
          {items.length === 0 && <Muted style={{ fontSize: 12, textAlign: 'center', paddingVertical: 12 }}>Vacío</Muted>}
          {items.map((a) => (
            <Pressable
              key={a.id}
              onPress={() => router.push({ pathname: '/postulacion/[id]', params: { id: a.id } })}
              style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.item, hovered && { borderColor: Colors.lilacBorder }]}>
              <Row style={{ gap: 8, alignItems: 'flex-start' }}>
                <CompanyAvatar name={a.company} size={28} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemRole} numberOfLines={2}>
                    {a.role}
                  </Text>
                  <Text style={styles.itemCompany} numberOfLines={1}>
                    {a.company}
                  </Text>
                </View>
              </Row>
              {!STATUS[a.status].closed && a.status !== 'rechazada' ? <FollowUpTag date={a.nextFollowUp} /> : null}
              <Row style={{ justifyContent: 'space-between' }}>
                <MoveBtn icon="chevron-back" label="Mover a la etapa anterior" disabled={BOARD_COLUMNS.indexOf(a.status) <= 0} onPress={() => move(a, -1)} />
                {a.status !== s ? <Muted style={{ fontSize: 11 }}>{STATUS[a.status].label}</Muted> : null}
                <MoveBtn
                  icon="chevron-forward"
                  label="Mover a la etapa siguiente"
                  disabled={BOARD_COLUMNS.indexOf(a.status) < 0 || BOARD_COLUMNS.indexOf(a.status) >= BOARD_COLUMNS.length - 1}
                  onPress={() => move(a, 1)}
                />
              </Row>
            </Pressable>
          ))}
        </View>
      </View>
    );
  };

  if (!desktop) {
    return (
      <ScrollView style={{ flex: 1, backgroundColor: Colors.bg }} contentContainerStyle={{ padding: Space.lg, gap: Space.md, paddingBottom: 120 }}>
        <PageHeader title="Tablero" subtitle="Mové cada postulación por etapa con las flechas." />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {BOARD_COLUMNS.map((s) => (
            <Chip key={s} label={STATUS[s].label} selected={mobileCol === s} color={STATUS[s].color} bg={STATUS[s].bg} onPress={() => setMobileCol(s)} />
          ))}
        </ScrollView>
        {column(mobileCol)}
      </ScrollView>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg, padding: Space.xxl, gap: Space.lg }}>
      <PageHeader title="Tablero" subtitle="Vista tipo pipeline. Usá las flechas para mover cada postulación de etapa." />
      <ScrollView horizontal contentContainerStyle={{ gap: 12, paddingBottom: 12 }} style={{ flex: 1 }}>
        {BOARD_COLUMNS.map((s) => (
          <ScrollView key={s} style={{ width: 240 }} contentContainerStyle={{ paddingBottom: 24 }}>
            {column(s, 240)}
          </ScrollView>
        ))}
      </ScrollView>
    </View>
  );
}

function MoveBtn({ icon, onPress, disabled, label }: { icon: 'chevron-back' | 'chevron-forward'; onPress: () => void; disabled?: boolean; label: string }) {
  return (
    <Pressable accessibilityLabel={label} onPress={onPress} disabled={disabled} hitSlop={6} style={[styles.move, disabled && { opacity: 0.25 }]}>
      <Ionicons name={icon} size={16} color={Colors.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  column: { backgroundColor: Colors.surfaceAlt, borderRadius: Radius.lg, padding: 10, gap: 10 },
  colHeader: { paddingHorizontal: 4, gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  colTitle: { flex: 1, fontFamily: Fonts.bodyBold, fontSize: 13, color: Colors.text },
  colCount: { fontFamily: Fonts.bodySemi, fontSize: 12, color: Colors.textMuted },
  item: { backgroundColor: Colors.surface, borderRadius: Radius.md, padding: 10, gap: 8, borderWidth: 1, borderColor: Colors.border, ...shadow },
  itemRole: { fontFamily: Fonts.bodySemi, fontSize: 13, color: Colors.text },
  itemCompany: { fontFamily: Fonts.body, fontSize: 12, color: Colors.textMuted },
  move: { padding: 4, borderRadius: Radius.sm, backgroundColor: Colors.surfaceAlt },
});
