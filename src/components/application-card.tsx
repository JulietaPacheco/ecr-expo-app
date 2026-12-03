import { Icon } from './icon';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { CLINICAL_ROLES, SOURCES, STATUS } from '@/constants/catalog';
import { Colors, Fonts } from '@/constants/theme';
import { daysFrom, formatDate, relativeDays } from '@/lib/dates';
import { useStore } from '@/store/useStore';
import type { Application } from '@/types';
import { Card, Muted, Row, StatusBadge } from './ui';

export function CompanyAvatar({ name, size = 40 }: { name: string; size?: number }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
  const hues = ['#44344D', '#6C5A8A', '#8A6D3B', '#3E6A73', '#7A4A5E', '#4E5D8C'];
  const color = hues[(name.charCodeAt(0) || 0) % hues.length];
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 4, backgroundColor: color }]}>
      <Text style={[styles.avatarText, { fontSize: size * 0.38 }]}>{initials || '?'}</Text>
    </View>
  );
}

export function FollowUpTag({ date }: { date?: string }) {
  const d = daysFrom(date);
  if (d === null) return null;
  const overdue = d < 0;
  const soon = d >= 0 && d <= 2;
  const color = overdue ? Colors.danger : soon ? '#A36A00' : Colors.textMuted;
  return (
    <Row style={{ gap: 4 }}>
      <Icon name="alarm" size={13} color={color} />
      <Text style={{ fontFamily: Fonts.bodySemi, fontSize: 12, color }}>
        Seguimiento {relativeDays(date)}
      </Text>
    </Row>
  );
}

export function ApplicationCard({ app, compact }: { app: Application; compact?: boolean }) {
  const cv = useStore((s) => s.cvs.find((c) => c.id === app.cvId));
  const showFollow = !STATUS[app.status].closed && app.status !== 'rechazada';
  return (
    <Card onPress={() => router.push({ pathname: '/postulacion/[id]', params: { id: app.id } })} style={compact && { padding: 12 }}>
      <Row style={{ alignItems: 'flex-start', gap: 12 }}>
        <CompanyAvatar name={app.company} size={compact ? 34 : 40} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.role} numberOfLines={2}>
            {app.role}
          </Text>
          <Text style={styles.company} numberOfLines={1}>
            {app.company}
            {app.location ? ` · ${app.location}` : ''}
          </Text>
        </View>
        {!compact && <StatusBadge status={app.status} />}
        {app.priority === 1 && <Icon name="star" filled size={15} color={Colors.accent} />}
      </Row>
      <Row wrap style={{ gap: 12, marginTop: 4 }}>
        {compact && <StatusBadge status={app.status} small />}
        {app.clinicalRole ? (
          <View style={styles.roleTag}>
            <Text style={styles.roleText}>{CLINICAL_ROLES[app.clinicalRole]}</Text>
          </View>
        ) : null}
        {app.appliedAt ? <Muted style={styles.meta}>{formatDate(app.appliedAt)}</Muted> : null}
        {!compact && <Muted style={styles.meta}>{SOURCES[app.source]}</Muted>}
        {cv ? (
          <Row style={{ gap: 4 }}>
            <Icon name="attach" size={13} color={Colors.textMuted} />
            <Muted style={styles.meta} numberOfLines={1}>
              {cv.name}
            </Muted>
          </Row>
        ) : null}
        {showFollow ? <FollowUpTag date={app.nextFollowUp} /> : null}
      </Row>
    </Card>
  );
}

const styles = StyleSheet.create({
  avatar: { alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontFamily: Fonts.bodyBold },
  role: { fontFamily: Fonts.bodyBold, fontSize: 15, color: Colors.text },
  company: { fontFamily: Fonts.body, fontSize: 13, color: Colors.textMuted },
  meta: { fontSize: 12 },
  roleTag: { backgroundColor: Colors.surfaceAlt, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 },
  roleText: { fontFamily: Fonts.bodySemi, fontSize: 11, color: Colors.primary },
});
