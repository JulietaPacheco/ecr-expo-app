import { Icon } from '@/components/icon';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';

import { CompanyAvatar } from '@/components/application-card';
import { DateField } from '@/components/date-field';
import {
  Body,
  Button,
  Card,
  Chip,
  ChipSelect,
  confirmAction,
  Empty,
  Field,
  H1,
  H2,
  IconButton,
  Muted,
  Row,
  Screen,
  StatusBadge,
  useIsDesktop,
} from '@/components/ui';
import { CLINICAL_ROLES, EVENT_TYPES, MODALITIES, PRIORITIES, SOURCES, STATUS, STATUS_ORDER } from '@/constants/catalog';
import { Colors, Fonts, Radius } from '@/constants/theme';
import { formatDate, formatDateTime, relativeDays } from '@/lib/dates';
import { openStoredFile } from '@/lib/files';
import { useStore } from '@/store/useStore';
import type { EventType } from '@/types';

const LOG_TYPES: EventType[] = ['nota', 'seguimiento', 'email', 'entrevista'];

export default function ApplicationDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const app = useStore((s) => s.applications.find((a) => a.id === id));
  const cv = useStore((s) => s.cvs.find((c) => c.id === app?.cvId));
  const { setStatus, addEvent, deleteEvent, deleteApplication, updateApplication } = useStore.getState();
  const desktop = useIsDesktop();

  const [logType, setLogType] = useState<EventType>('nota');
  const [logText, setLogText] = useState('');
  const [logDetail, setLogDetail] = useState('');

  if (!app) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Postulación' }} />
        <Empty icon="alert" title="No encontramos esta postulación" action={<Button title="Volver" onPress={() => router.navigate('/postulaciones')} />} />
      </Screen>
    );
  }

  const addLog = () => {
    if (!logText.trim()) return;
    addEvent(app.id, { date: new Date().toISOString(), type: logType, title: logText.trim(), detail: logDetail.trim() || undefined });
    setLogText('');
    setLogDetail('');
  };

  const remove = () =>
    confirmAction('Eliminar postulación', `¿Seguro que querés eliminar "${app.role}" en ${app.company}?`, () => {
      deleteApplication(app.id);
      router.navigate('/postulaciones');
    });

  const followUpText = `Hola${app.contactName ? ` ${app.contactName.split(' ')[0]}` : ''}, ¿cómo estás? Te escribo para hacer seguimiento de mi postulación al puesto de ${app.role} en ${app.company}${app.appliedAt ? ` (enviada el ${formatDate(app.appliedAt)})` : ''}. Sigo muy interesada/o en la posición y me encantaría saber si hay novedades sobre el proceso. ¡Muchas gracias!`;

  const sendFollowUp = () => {
    const subject = encodeURIComponent(`Seguimiento postulación – ${app.role}`);
    const body = encodeURIComponent(followUpText);
    Linking.openURL(`mailto:${app.contactEmail ?? ''}?subject=${subject}&body=${body}`);
    addEvent(app.id, { date: new Date().toISOString(), type: 'seguimiento', title: 'Email de seguimiento enviado', detail: app.contactEmail });
  };

  const events = [...app.events].sort((a, b) => (a.date < b.date ? 1 : -1));
  const closed = STATUS[app.status].closed || app.status === 'rechazada';

  const info: [string, string | undefined][] = [
    ['Rol', app.clinicalRole ? CLINICAL_ROLES[app.clinicalRole] : undefined],
    ['Fuente', SOURCES[app.source]],
    ['Fecha de postulación', app.appliedAt ? formatDate(app.appliedAt) : undefined],
    ['Ubicación', app.location],
    ['Modalidad', app.modality ? MODALITIES[app.modality] : undefined],
    ['Salario', app.salary],
    ['Prioridad', PRIORITIES[app.priority]],
    ['Contacto', app.contactName],
    ['Email del contacto', app.contactEmail],
    ['Carta de presentación', app.coverLetter ? 'Sí' : 'No'],
  ];

  return (
    <Screen>
      <Stack.Screen options={{ title: app.company }} />

      <Card>
        <Row style={{ alignItems: 'flex-start', gap: 14 }}>
          <CompanyAvatar name={app.company} size={56} />
          <View style={{ flex: 1, gap: 4 }}>
            <H1 style={{ fontSize: 22 }}>{app.role}</H1>
            <Body style={{ color: Colors.textMuted }}>{app.company}</Body>
            <Row wrap style={{ marginTop: 6 }}>
              <StatusBadge status={app.status} />
              {app.priority === 1 && (
                <Row style={{ gap: 4 }}>
                  <Icon name="star" filled size={14} color={Colors.accent} />
                  <Muted style={{ fontSize: 12 }}>Prioridad alta</Muted>
                </Row>
              )}
            </Row>
          </View>
        </Row>
        <Row wrap style={{ marginTop: 8 }}>
          <Button small title="Editar" icon="edit" variant="outline" onPress={() => router.push({ pathname: '/postulacion/editar', params: { id: app.id } })} />
          {app.jobUrl ? <Button small title="Ver oferta" icon="external" variant="outline" onPress={() => Linking.openURL(app.jobUrl!)} /> : null}
          {!closed ? <Button small title="Escribir seguimiento" icon="mail" variant="outline" onPress={sendFollowUp} /> : null}
          <Button small title="Eliminar" icon="trash" variant="danger" onPress={remove} />
        </Row>
      </Card>

      <View style={{ flexDirection: desktop ? 'row' : 'column', gap: 16, alignItems: 'flex-start' }}>
        <View style={{ flex: 1, gap: 16, width: desktop ? undefined : '100%' }}>
          <Card>
            <H2>Cambiar estado</H2>
            <ChipSelect
              value={app.status}
              onChange={(v) => v && setStatus(app.id, v)}
              options={STATUS_ORDER.map((s) => ({ value: s, label: STATUS[s].label, color: STATUS[s].color, bg: STATUS[s].bg }))}
            />
            {!closed && (
              <View style={{ marginTop: 8 }}>
                <DateField
                  label="Próximo seguimiento"
                  value={app.nextFollowUp}
                  onChange={(v) => updateApplication(app.id, { nextFollowUp: v })}
                  quick={[
                    { label: '+3 días', days: 3 },
                    { label: '+1 semana', days: 7 },
                    { label: '+2 semanas', days: 14 },
                  ]}
                />
                {app.nextFollowUp ? <Muted style={{ fontSize: 12 }}>Recordatorio {relativeDays(app.nextFollowUp)}</Muted> : null}
              </View>
            )}
          </Card>

          <Card>
            <H2>CV enviado</H2>
            {cv ? (
              <Row style={styles.cvBox}>
                <Icon name="file-text" size={26} color={Colors.primary} />
                <View style={{ flex: 1 }}>
                  <Body style={{ fontFamily: Fonts.bodySemi }}>{cv.name}</Body>
                  <Muted style={{ fontSize: 12 }}>{[cv.targetRole, cv.language, cv.fileName].filter(Boolean).join(' · ') || 'Sin archivo adjunto'}</Muted>
                </View>
                {cv.fileUri ? <IconButton icon="download" label="Abrir archivo" onPress={() => openStoredFile(cv.fileUri!, cv.fileName)} /> : null}
                {cv.link ? <IconButton icon="external" label="Abrir link" onPress={() => Linking.openURL(cv.link!)} /> : null}
              </Row>
            ) : (
              <Row wrap>
                <Muted style={{ flex: 1 }}>No registraste qué CV enviaste.</Muted>
                <Button small variant="outline" title="Asignar CV" onPress={() => router.push({ pathname: '/postulacion/editar', params: { id: app.id } })} />
              </Row>
            )}
          </Card>

          <Card>
            <H2>Detalles</H2>
            <View style={{ gap: 8 }}>
              {info
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <Row key={k} style={{ alignItems: 'flex-start' }}>
                    <Muted style={{ width: 160, fontSize: 13 }}>{k}</Muted>
                    <Body style={{ flex: 1, fontSize: 14 }}>{v}</Body>
                  </Row>
                ))}
            </View>
            {app.notes ? (
              <View style={styles.notes}>
                <Body style={{ fontSize: 14 }}>{app.notes}</Body>
              </View>
            ) : null}
          </Card>
        </View>

        <View style={{ flex: 1.1, gap: 16, width: desktop ? undefined : '100%' }}>
          <Card>
            <H2>Registrar actividad</H2>
            <Row wrap style={{ gap: 6 }}>
              {LOG_TYPES.map((t) => (
                <Chip key={t} label={EVENT_TYPES[t].label} icon={EVENT_TYPES[t].icon} selected={logType === t} onPress={() => setLogType(t)} />
              ))}
            </Row>
            <Field
              placeholder={
                logType === 'entrevista' ? 'Ej: Entrevista con RRHH' : logType === 'email' ? 'Ej: Me pidieron referencias' : logType === 'seguimiento' ? 'Ej: Escribí al recruiter por LinkedIn' : 'Ej: Averiguar beneficios'
              }
              value={logText}
              onChangeText={setLogText}
              onSubmitEditing={addLog}
            />
            <Field placeholder="Detalle (opcional)" value={logDetail} onChangeText={setLogDetail} multiline />
            <Button title="Agregar al historial" icon="add" onPress={addLog} disabled={!logText.trim()} style={{ alignSelf: 'flex-start' }} />
          </Card>

          <Card>
            <H2>Historial</H2>
            <View style={{ marginTop: 4 }}>
              {events.map((e, i) => (
                <Row key={e.id} style={{ alignItems: 'flex-start', gap: 12 }}>
                  <View style={{ alignItems: 'center' }}>
                    <View style={styles.tlIcon}>
                      <Icon name={EVENT_TYPES[e.type].icon} size={15} color={Colors.primary} />
                    </View>
                    {i < events.length - 1 && <View style={styles.tlLine} />}
                  </View>
                  <View style={{ flex: 1, paddingBottom: 14, gap: 2 }}>
                    <Text style={styles.tlTitle}>{e.title}</Text>
                    {e.detail ? <Muted style={{ fontSize: 13 }}>{e.detail}</Muted> : null}
                    <Muted style={{ fontSize: 11 }}>
                      {EVENT_TYPES[e.type].label} · {formatDateTime(e.date)}
                    </Muted>
                  </View>
                  {e.type !== 'creada' && <IconButton icon="close" label="Eliminar evento" onPress={() => deleteEvent(app.id, e.id)} />}
                </Row>
              ))}
            </View>
          </Card>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cvBox: { backgroundColor: Colors.surfaceAlt, padding: 12, borderRadius: Radius.md, gap: 12 },
  notes: { backgroundColor: '#FBF7EC', borderLeftWidth: 3, borderLeftColor: Colors.accent, padding: 12, borderRadius: Radius.sm, marginTop: 8 },
  tlIcon: { width: 30, height: 30, borderRadius: 15, backgroundColor: Colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  tlLine: { width: 2, flex: 1, minHeight: 14, backgroundColor: Colors.border },
  tlTitle: { fontFamily: Fonts.bodySemi, fontSize: 14, color: Colors.text },
});
