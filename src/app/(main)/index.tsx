import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ApplicationCard } from '@/components/application-card';
import { Body, Button, Card, Empty, H2, Muted, PageHeader, Row, Screen, useIsDesktop } from '@/components/ui';
import { STATUS, STATUS_ORDER } from '@/constants/catalog';
import { Colors, Fonts, Radius } from '@/constants/theme';
import { daysFrom } from '@/lib/dates';
import { useStore } from '@/store/useStore';

export default function Dashboard() {
  const apps = useStore((s) => s.applications);
  const cvs = useStore((s) => s.cvs);
  const loadDemo = useStore((s) => s.loadDemo);
  const desktop = useIsDesktop();

  const stats = useMemo(() => {
    const sent = apps.filter((a) => a.status !== 'guardada');
    const active = apps.filter((a) => !STATUS[a.status].closed && a.status !== 'guardada');
    const responded = sent.filter((a) => !['postulada'].includes(a.status));
    const interviews = sent.filter((a) => ['entrevista', 'prueba', 'oferta', 'aceptada'].includes(a.status) || a.events.some((e) => e.type === 'entrevista'));
    const offers = sent.filter((a) => ['oferta', 'aceptada'].includes(a.status));
    const last7 = sent.filter((a) => {
      const d = daysFrom(a.appliedAt);
      return d !== null && d >= -7;
    });
    const pct = (n: number) => (sent.length ? Math.round((n / sent.length) * 100) : 0);
    return {
      total: sent.length,
      active: active.length,
      last7: last7.length,
      responseRate: pct(responded.length),
      interviewRate: pct(interviews.length),
      offers: offers.length,
    };
  }, [apps]);

  const followUps = useMemo(
    () =>
      apps
        .filter((a) => !STATUS[a.status].closed && a.status !== 'rechazada' && a.nextFollowUp && (daysFrom(a.nextFollowUp) ?? 99) <= 3)
        .sort((a, b) => (a.nextFollowUp! < b.nextFollowUp! ? -1 : 1)),
    [apps],
  );

  const byStatus = useMemo(() => STATUS_ORDER.map((s) => ({ s, n: apps.filter((a) => a.status === s).length })), [apps]);
  const maxN = Math.max(1, ...byStatus.map((x) => x.n));

  const cvPerformance = useMemo(
    () =>
      cvs
        .map((cv) => {
          const used = apps.filter((a) => a.cvId === cv.id && a.status !== 'guardada');
          const advanced = used.filter((a) => ['revision', 'entrevista', 'prueba', 'oferta', 'aceptada'].includes(a.status));
          return { cv, used: used.length, rate: used.length ? Math.round((advanced.length / used.length) * 100) : 0 };
        })
        .filter((x) => x.used > 0)
        .sort((a, b) => b.rate - a.rate),
    [apps, cvs],
  );

  const recent = useMemo(() => [...apps].sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1)).slice(0, 4), [apps]);

  if (apps.length === 0) {
    return (
      <Screen>
        <PageHeader title="¡Hola! 👋" subtitle="Tu CRM personal de búsqueda laboral." />
        <Card>
          <Empty
            icon="briefcase-outline"
            title="Empezá a registrar tus postulaciones"
            text="Cargá cada postulación, qué CV enviaste y cuándo hacer seguimiento. También podés pegar un link de Workday/LinkedIn o un mail de la empresa y lo completamos por vos."
            action={
              <Row wrap style={{ justifyContent: 'center' }}>
                <Button title="Nueva postulación" icon="add" onPress={() => router.push('/postulacion/editar')} />
                <Button title="Importar link o mail" icon="cloud-download-outline" variant="outline" onPress={() => router.navigate('/importar')} />
                <Button title="Ver datos de ejemplo" icon="sparkles-outline" variant="ghost" onPress={loadDemo} />
              </Row>
            }
          />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen>
      <PageHeader
        title="Inicio"
        subtitle="Resumen de tu búsqueda laboral"
        right={desktop ? <Button title="Importar" icon="cloud-download-outline" variant="outline" onPress={() => router.navigate('/importar')} /> : undefined}
      />

      <View style={[styles.kpis, { flexDirection: 'row', flexWrap: 'wrap' }]}>
        <Kpi compact={!desktop} label="Postulaciones enviadas" value={stats.total} icon="paper-plane-outline" hint={`${stats.last7} en los últimos 7 días`} />
        <Kpi compact={!desktop} label="Procesos activos" value={stats.active} icon="pulse-outline" />
        <Kpi compact={!desktop} label="Tasa de respuesta" value={`${stats.responseRate}%`} icon="mail-open-outline" />
        <Kpi compact={!desktop} label="Llegaron a entrevista" value={`${stats.interviewRate}%`} icon="people-outline" hint={`${stats.offers} oferta(s)`} />
      </View>

      <View style={[styles.cols, !desktop && { flexDirection: 'column' }]}>
        <View style={{ flex: 1.3, gap: 16 }}>
          <Card>
            <Row>
              <Ionicons name="alarm-outline" size={20} color={Colors.primary} />
              <H2>Seguimientos pendientes</H2>
            </Row>
            {followUps.length === 0 ? (
              <Muted>No tenés seguimientos para los próximos días. 🎉</Muted>
            ) : (
              <View style={{ gap: 10, marginTop: 4 }}>
                {followUps.map((a) => (
                  <ApplicationCard key={a.id} app={a} compact />
                ))}
              </View>
            )}
          </Card>
          <Card>
            <H2>Actividad reciente</H2>
            <View style={{ gap: 10, marginTop: 4 }}>
              {recent.map((a) => (
                <ApplicationCard key={a.id} app={a} compact />
              ))}
            </View>
            <Button title="Ver todas" variant="ghost" icon="arrow-forward" onPress={() => router.navigate('/postulaciones')} style={{ alignSelf: 'flex-start' }} />
          </Card>
        </View>

        <View style={{ flex: 1, gap: 16 }}>
          <Card>
            <H2>Embudo por estado</H2>
            <View style={{ gap: 8, marginTop: 6 }}>
              {byStatus.map(({ s, n }) => (
                <Row key={s} style={{ gap: 10 }}>
                  <Text style={styles.funnelLabel}>{STATUS[s].label}</Text>
                  <View style={styles.barTrack}>
                    <View style={[styles.bar, { width: `${(n / maxN) * 100}%`, backgroundColor: STATUS[s].color }]} />
                  </View>
                  <Text style={styles.funnelN}>{n}</Text>
                </Row>
              ))}
            </View>
          </Card>
          <Card>
            <H2>Rendimiento por CV</H2>
            {cvPerformance.length === 0 ? (
              <Muted>Asociá un CV a tus postulaciones para ver cuál te trae más respuestas.</Muted>
            ) : (
              <View style={{ gap: 10, marginTop: 4 }}>
                {cvPerformance.map(({ cv, used, rate }) => (
                  <View key={cv.id} style={{ gap: 4 }}>
                    <Row>
                      <Body style={{ flex: 1, fontFamily: Fonts.bodySemi }} numberOfLines={1}>
                        {cv.name}
                      </Body>
                      <Muted style={{ fontSize: 12 }}>
                        {used} envío(s) · {rate}% avanzó
                      </Muted>
                    </Row>
                    <View style={styles.barTrack}>
                      <View style={[styles.bar, { width: `${Math.max(rate, 3)}%`, backgroundColor: Colors.accent }]} />
                    </View>
                  </View>
                ))}
              </View>
            )}
          </Card>
        </View>
      </View>
    </Screen>
  );
}

function Kpi({ label, value, icon, hint, compact }: { compact?: boolean; label: string; value: string | number; icon: React.ComponentProps<typeof Ionicons>['name']; hint?: string }) {
  return (
    <Card style={[styles.kpi, compact && { flexBasis: '45%', minWidth: 0, padding: 12 }]}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Muted style={{ fontSize: 13 }}>{label}</Muted>
        <Ionicons name={icon} size={18} color={Colors.lilacBorder} />
      </Row>
      <Text style={styles.kpiValue}>{value}</Text>
      {hint ? <Muted style={{ fontSize: 12 }}>{hint}</Muted> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  kpis: { gap: 12 },
  kpi: { flexGrow: 1, flexBasis: 200, minWidth: 150, gap: 4 },
  kpiValue: { fontFamily: Fonts.heading, fontSize: 28, color: Colors.text },
  cols: { flexDirection: 'row', gap: 16, alignItems: 'flex-start' },
  funnelLabel: { width: 104, fontFamily: Fonts.body, fontSize: 13, color: Colors.text },
  funnelN: { width: 24, textAlign: 'right', fontFamily: Fonts.bodySemi, fontSize: 13, color: Colors.text },
  barTrack: { flex: 1, height: 10, borderRadius: Radius.pill, backgroundColor: Colors.surfaceAlt, overflow: 'hidden' },
  bar: { height: '100%', borderRadius: Radius.pill },
});
