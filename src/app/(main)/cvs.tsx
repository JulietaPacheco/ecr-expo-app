import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Linking, View } from 'react-native';

import { Body, Button, Card, Empty, IconButton, Muted, PageHeader, Row, Screen, useIsDesktop } from '@/components/ui';
import { STATUS } from '@/constants/catalog';
import { Colors, Fonts } from '@/constants/theme';
import { formatDate } from '@/lib/dates';
import { openStoredFile } from '@/lib/files';
import { useStore } from '@/store/useStore';

export default function CVs() {
  const cvs = useStore((s) => s.cvs);
  const apps = useStore((s) => s.applications);
  const desktop = useIsDesktop();

  return (
    <Screen>
      <PageHeader
        title="Mis CVs"
        subtitle="Guardá cada versión de tu CV y mirá en qué postulaciones la usaste."
        right={<Button title="Agregar CV" icon="add" onPress={() => router.push('/cv/editar')} />}
      />
      {cvs.length === 0 ? (
        <Card>
          <Empty
            icon="document-text-outline"
            title="Todavía no cargaste ningún CV"
            text="Tip: tené una versión por tipo de rol o idioma (ej. “CV CRA – Español”, “CV CTA – English”). Así sabés cuál te da mejores resultados."
            action={<Button title="Agregar mi primer CV" icon="add" onPress={() => router.push('/cv/editar')} />}
          />
        </Card>
      ) : (
        <View style={{ flexDirection: desktop ? 'row' : 'column', flexWrap: 'wrap', gap: 12 }}>
          {cvs.map((cv) => {
            const used = apps.filter((a) => a.cvId === cv.id);
            const sent = used.filter((a) => a.status !== 'guardada');
            const advanced = sent.filter((a) => ['revision', 'entrevista', 'prueba', 'oferta', 'aceptada'].includes(a.status)).length;
            const rate = sent.length ? Math.round((advanced / sent.length) * 100) : null;
            return (
              <Card key={cv.id} style={desktop ? { flexBasis: '48%', flexGrow: 1 } : undefined}>
                <Row style={{ alignItems: 'flex-start', gap: 12 }}>
                  <View style={{ width: 44, height: 52, borderRadius: 6, backgroundColor: Colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
                    <Ionicons name="document-text" size={24} color={Colors.primary} />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Body style={{ fontFamily: Fonts.bodyBold }}>{cv.name}</Body>
                    <Muted style={{ fontSize: 12 }}>{[cv.targetRole, cv.language].filter(Boolean).join(' · ') || 'Sin rol objetivo'}</Muted>
                    <Muted style={{ fontSize: 12 }}>
                      {cv.fileName ? `📎 ${cv.fileName}` : cv.link ? '🔗 Link externo' : 'Sin archivo'} · creado {formatDate(cv.createdAt.slice(0, 10))}
                    </Muted>
                  </View>
                  {cv.fileUri ? <IconButton icon="download-outline" label="Abrir archivo" onPress={() => openStoredFile(cv.fileUri!, cv.fileName)} /> : null}
                  {cv.link ? <IconButton icon="open-outline" label="Abrir link" onPress={() => Linking.openURL(cv.link!)} /> : null}
                  <IconButton icon="create-outline" label="Editar" onPress={() => router.push({ pathname: '/cv/editar', params: { id: cv.id } })} />
                </Row>
                <Row wrap style={{ gap: 16, marginTop: 6 }}>
                  <Muted style={{ fontSize: 13 }}>
                    <Body style={{ fontFamily: Fonts.bodyBold, fontSize: 13 }}>{sent.length}</Body> envíos
                  </Muted>
                  <Muted style={{ fontSize: 13 }}>
                    <Body style={{ fontFamily: Fonts.bodyBold, fontSize: 13 }}>{rate === null ? '—' : `${rate}%`}</Body> avanzó de etapa
                  </Muted>
                </Row>
                {used.length > 0 && (
                  <View style={{ gap: 4, marginTop: 4 }}>
                    {used.slice(0, 5).map((a) => (
                      <Row key={a.id} style={{ gap: 8 }}>
                        <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: STATUS[a.status].color }} />
                        <Muted
                          style={{ fontSize: 13, flex: 1 }}
                          numberOfLines={1}>
                          {a.company} – {a.role}
                        </Muted>
                        <Muted style={{ fontSize: 12, color: STATUS[a.status].color }}>{STATUS[a.status].label}</Muted>
                      </Row>
                    ))}
                    {used.length > 5 && <Muted style={{ fontSize: 12 }}>y {used.length - 5} más…</Muted>}
                  </View>
                )}
              </Card>
            );
          })}
        </View>
      )}
    </Screen>
  );
}
