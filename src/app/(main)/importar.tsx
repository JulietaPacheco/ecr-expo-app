import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Body, Button, Card, Chip, Field, H2, Muted, notify, PageHeader, Row, Screen, StatusBadge, useIsDesktop } from '@/components/ui';
import { SOURCES, STATUS } from '@/constants/catalog';
import { Colors, Fonts, Radius } from '@/constants/theme';
import { csvToApplications, ImportedRow } from '@/lib/csv';
import { pickTextFile } from '@/lib/files';
import { matchApplications, parseEmail, parseJobUrl, ParsedEmail } from '@/lib/parsers';
import { useStore } from '@/store/useStore';

type Tab = 'link' | 'mail' | 'csv';

export default function ImportScreen() {
  const [tab, setTab] = useState<Tab>('link');
  const desktop = useIsDesktop();
  return (
    <Screen>
      <PageHeader title="Importar" subtitle="Cargá postulaciones desde un link de la oferta, un mail de la empresa o una planilla." />
      <Row wrap style={{ gap: 6 }}>
        <Chip label="Link de la oferta" icon="link-outline" selected={tab === 'link'} onPress={() => setTab('link')} />
        <Chip label="Mail de la empresa" icon="mail-outline" selected={tab === 'mail'} onPress={() => setTab('mail')} />
        <Chip label="Planilla CSV / Excel" icon="grid-outline" selected={tab === 'csv'} onPress={() => setTab('csv')} />
      </Row>
      <View style={{ flexDirection: desktop ? 'row' : 'column', gap: 16, alignItems: 'flex-start' }}>
        <View style={{ flex: 1.4, width: desktop ? undefined : '100%' }}>
          {tab === 'link' && <LinkImport />}
          {tab === 'mail' && <MailImport />}
          {tab === 'csv' && <CsvImport />}
        </View>
        <View style={{ flex: 1, width: desktop ? undefined : '100%' }}>
          <Integrations />
        </View>
      </View>
    </Screen>
  );
}

/* ---------------- Link ---------------- */

function LinkImport() {
  const [url, setUrl] = useState('');
  const parsed = useMemo(() => parseJobUrl(url), [url]);

  const paste = async () => setUrl(await Clipboard.getStringAsync());

  return (
    <Card>
      <H2>Desde un link</H2>
      <Muted>Funciona con Workday (myworkdayjobs.com), LinkedIn, Greenhouse, Lever, Indeed, Computrabajo, Bumeran, ZonaJobs y sitios de empleo de empresas.</Muted>
      <Field
        placeholder="https://empresa.wd5.myworkdayjobs.com/…/job/…/Clinical-Research-Associate_JR123"
        value={url}
        onChangeText={setUrl}
        autoCapitalize="none"
        keyboardType="url"
      />
      <Row>
        <Button small variant="outline" title="Pegar del portapapeles" icon="clipboard-outline" onPress={paste} />
      </Row>
      {parsed && (
        <View style={{ backgroundColor: Colors.surfaceAlt, borderRadius: Radius.md, padding: 12, gap: 6 }}>
          <Detected label="Fuente" value={SOURCES[parsed.source]} />
          <Detected label="Empresa" value={parsed.company} />
          <Detected label="Puesto" value={parsed.role} />
          <Muted style={{ fontSize: 12 }}>Vas a poder revisar y completar todo antes de guardar.</Muted>
        </View>
      )}
      <Button
        title="Continuar"
        icon="arrow-forward"
        disabled={!parsed}
        style={{ alignSelf: 'flex-start' }}
        onPress={() =>
          parsed &&
          router.push({
            pathname: '/postulacion/editar',
            params: { jobUrl: parsed.jobUrl, company: parsed.company ?? '', role: parsed.role ?? '', source: parsed.source },
          })
        }
      />
    </Card>
  );
}

function Detected({ label, value }: { label: string; value?: string }) {
  return (
    <Row>
      <Muted style={{ width: 80, fontSize: 13 }}>{label}</Muted>
      <Body style={{ flex: 1, fontSize: 14, fontFamily: value ? Fonts.bodySemi : Fonts.body, color: value ? Colors.text : Colors.textMuted }}>
        {value ?? 'No detectado – completalo a mano'}
      </Body>
    </Row>
  );
}

/* ---------------- Mail ---------------- */

const SAMPLE_MAIL = `De: IQVIA Talent Acquisition <talent@iqvia.com>
Asunto: Entrevista – Clinical Research Associate
Hola Juli, gracias por tu postulación al puesto de Clinical Research Associate en IQVIA. Nos gustaría coordinar una entrevista. ¿Podrías indicarnos tu disponibilidad para esta semana?`;

function MailImport() {
  const apps = useStore((s) => s.applications);
  const { setStatus, addEvent } = useStore.getState();
  const [text, setText] = useState('');
  const [result, setResult] = useState<ParsedEmail | null>(null);

  const analyze = () => setResult(text.trim() ? parseEmail(text) : null);
  const matches = useMemo(() => (result ? matchApplications(apps, result.company, result.role).slice(0, 3) : []), [apps, result]);

  const applyTo = (id: string) => {
    if (!result) return;
    const app = apps.find((a) => a.id === id)!;
    addEvent(id, {
      date: new Date().toISOString(),
      type: result.status === 'entrevista' ? 'entrevista' : 'email',
      title: result.subject ?? 'Email recibido',
      detail: result.summary,
    });
    if (app.status !== result.status && result.status !== 'revision') setStatus(id, result.status, 'Actualizado desde un mail importado');
    setText('');
    setResult(null);
    router.push({ pathname: '/postulacion/[id]', params: { id } });
  };

  const createNew = () => {
    if (!result) return;
    router.push({
      pathname: '/postulacion/editar',
      params: {
        company: result.company ?? '',
        role: result.role ?? '',
        source: result.source,
        status: result.status === 'revision' ? 'postulada' : result.status,
        jobUrl: result.jobUrl ?? '',
        contactName: result.fromName ?? '',
        contactEmail: result.fromEmail && !/no-?reply|workday|notification/i.test(result.fromEmail) ? result.fromEmail : '',
        emailSubject: result.subject ?? '',
        emailSummary: result.summary,
      },
    });
  };

  return (
    <Card>
      <H2>Desde un mail</H2>
      <Muted>
        Copiá el mail completo (idealmente con las líneas “De:” y “Asunto:”) y pegalo acá. Detectamos empresa, puesto y si es una confirmación, una entrevista, una prueba, una oferta o un rechazo.
      </Muted>
      <Field multiline value={text} onChangeText={setText} placeholder={'De: …\nAsunto: …\n\nCuerpo del mail…'} />
      <Row wrap>
        <Button title="Analizar mail" icon="sparkles-outline" onPress={analyze} disabled={!text.trim()} />
        <Button small variant="ghost" title="Probar con un ejemplo" onPress={() => setText(SAMPLE_MAIL)} />
      </Row>
      {result && (
        <View style={{ backgroundColor: Colors.surfaceAlt, borderRadius: Radius.md, padding: 12, gap: 8 }}>
          <Row>
            <Muted style={{ width: 80, fontSize: 13 }}>Estado</Muted>
            <StatusBadge status={result.status} />
          </Row>
          <Muted style={{ fontSize: 12 }}>{result.statusReason}</Muted>
          <Detected label="Empresa" value={result.company} />
          <Detected label="Puesto" value={result.role} />
          <Detected label="Fuente" value={SOURCES[result.source]} />
          {matches.length > 0 && (
            <View style={{ gap: 6, marginTop: 6 }}>
              <Body style={{ fontFamily: Fonts.bodySemi, fontSize: 14 }}>¿Es de alguna de estas postulaciones?</Body>
              {matches.map((m) => (
                <Row key={m.id} style={{ backgroundColor: Colors.surface, borderRadius: Radius.sm, padding: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Body style={{ fontSize: 14 }} numberOfLines={1}>
                      {m.role}
                    </Body>
                    <Muted style={{ fontSize: 12 }}>
                      {m.company} · {STATUS[m.status].label}
                    </Muted>
                  </View>
                  <Button small title="Actualizar esta" onPress={() => applyTo(m.id)} />
                </Row>
              ))}
            </View>
          )}
          <Button small variant="outline" title="Crear nueva postulación con estos datos" icon="add" onPress={createNew} style={{ alignSelf: 'flex-start', marginTop: 4 }} />
        </View>
      )}
    </Card>
  );
}

/* ---------------- CSV ---------------- */

function CsvImport() {
  const importApplications = useStore((s) => s.importApplications);
  const [rows, setRows] = useState<ImportedRow[] | null>(null);
  const [text, setText] = useState('');

  const pick = async () => {
    try {
      const content = await pickTextFile(['text/csv', 'text/comma-separated-values', 'text/plain', 'application/vnd.ms-excel', '*/*']);
      if (content) {
        setText(content);
        setRows(csvToApplications(content));
      }
    } catch (e) {
      notify('No se pudo leer el archivo', String(e));
    }
  };

  const doImport = () => {
    if (!rows?.length) return;
    const n = importApplications(rows);
    notify('¡Listo!', `Se importaron ${n} postulaciones.`);
    setRows(null);
    setText('');
    router.navigate('/postulaciones');
  };

  return (
    <Card>
      <H2>Desde una planilla</H2>
      <Muted>
        Si ya llevabas tus postulaciones en Excel o Google Sheets, exportalas como CSV. Reconocemos columnas como Empresa, Puesto, Estado, Fecha, Fuente, Link, Contacto y Notas (en español o inglés).
      </Muted>
      <Row wrap>
        <Button title="Elegir archivo CSV" icon="document-outline" variant="outline" onPress={pick} />
      </Row>
      <Field
        multiline
        placeholder={'…o pegá el contenido acá\nEmpresa,Puesto,Estado,Fecha\nIQVIA,CRA I,Entrevista,2026-11-20'}
        value={text}
        onChangeText={(t) => {
          setText(t);
          setRows(t.trim() ? csvToApplications(t) : null);
        }}
      />
      {rows && (
        <View style={{ gap: 6 }}>
          <Body style={{ fontFamily: Fonts.bodySemi }}>{rows.length} fila(s) detectadas</Body>
          {rows.slice(0, 5).map((r, i) => (
            <Muted key={i} style={{ fontSize: 13 }} numberOfLines={1}>
              • {r.company} – {r.role} ({STATUS[r.status ?? 'postulada'].label})
            </Muted>
          ))}
          {rows.length > 5 && <Muted style={{ fontSize: 12 }}>y {rows.length - 5} más…</Muted>}
          <Button title={`Importar ${rows.length}`} icon="cloud-download-outline" onPress={doImport} disabled={!rows.length} style={{ alignSelf: 'flex-start' }} />
        </View>
      )}
    </Card>
  );
}

/* ---------------- Integrations roadmap ---------------- */

function Integrations() {
  const items: { icon: React.ComponentProps<typeof Ionicons>['name']; title: string; status: string; text: string; ready: boolean }[] = [
    { icon: 'link-outline', title: 'Links de Workday / LinkedIn', status: 'Disponible', text: 'Pegá el link y completamos empresa, puesto y fuente.', ready: true },
    { icon: 'mail-outline', title: 'Mails (copiar y pegar)', status: 'Disponible', text: 'Detecta confirmaciones, entrevistas, pruebas, ofertas y rechazos.', ready: true },
    { icon: 'grid-outline', title: 'Excel / Google Sheets (CSV)', status: 'Disponible', text: 'Importá y exportá tu historial completo.', ready: true },
    {
      icon: 'logo-google',
      title: 'Conexión directa con Gmail / Outlook',
      status: 'Próximamente',
      text: 'Leer automáticamente los mails de recruiters. Requiere un backend con OAuth y la verificación de Google/Microsoft.',
      ready: false,
    },
    {
      icon: 'briefcase-outline',
      title: 'Sincronizar cuenta de Workday',
      status: 'No disponible',
      text: 'Workday no ofrece una API pública para candidatos; cada empresa tiene su propio portal. Por eso usamos el link de la oferta y los mails de confirmación.',
      ready: false,
    },
  ];
  return (
    <Card>
      <H2>Integraciones</H2>
      <View style={{ gap: 12, marginTop: 4 }}>
        {items.map((it) => (
          <Row key={it.title} style={{ alignItems: 'flex-start', gap: 10 }}>
            <Ionicons name={it.icon} size={20} color={it.ready ? Colors.primary : Colors.textMuted} />
            <View style={{ flex: 1, gap: 2 }}>
              <Row wrap style={{ gap: 6 }}>
                <Body style={{ fontFamily: Fonts.bodySemi, fontSize: 14 }}>{it.title}</Body>
                <Muted style={{ fontSize: 11, color: it.ready ? Colors.success : Colors.textMuted }}>{it.status}</Muted>
              </Row>
              <Muted style={{ fontSize: 13 }}>{it.text}</Muted>
            </View>
          </Row>
        ))}
      </View>
    </Card>
  );
}
