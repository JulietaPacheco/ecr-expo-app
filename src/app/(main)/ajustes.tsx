import { Platform, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Body, Button, Card, confirmAction, H2, Muted, notify, PageHeader, Row, Screen } from '@/components/ui';
import { Colors, Fonts, Radius } from '@/constants/theme';
import { daysWithoutBackup, exportBackup, readBackupFile } from '@/lib/backup';
import { applicationsToCSV } from '@/lib/csv';
import { formatDateTime, today } from '@/lib/dates';
import { APP_VERSION, FEEDBACK_EMAIL, openFeedback } from '@/lib/feedback';
import { exportTextFile } from '@/lib/files';
import { useStore } from '@/store/useStore';

export default function Settings() {
  const apps = useStore((s) => s.applications);
  const cvs = useStore((s) => s.cvs);
  const lastExportAt = useStore((s) => s.lastExportAt);
  const { restoreBackup, clearAll, loadDemo } = useStore.getState();
  const daysWithout = daysWithoutBackup();

  const doExport = async () => {
    try {
      await exportBackup();
    } catch (e) {
      notify('No se pudo exportar', String(e));
    }
  };

  const exportCSV = async () => {
    await exportTextFile(`postulaciones-${today()}.csv`, applicationsToCSV(apps, cvs), 'text/csv');
  };

  const importBackup = async () => {
    try {
      const data = await readBackupFile();
      if (!data) return;
      if ('error' in data) {
        notify('Archivo no válido', data.error);
        return;
      }
      confirmAction(
        'Importar respaldo',
        `El archivo tiene ${data.applications.length} postulaciones y ${data.cvs?.length ?? 0} CVs. Se van a sumar a tus datos actuales, sin duplicar.`,
        () => {
          restoreBackup(data, 'merge');
          notify('Respaldo importado', `Ahora tenés ${useStore.getState().applications.length} postulaciones.`);
        },
        'Importar',
      );
    } catch (e) {
      notify('No se pudo leer el respaldo', String(e));
    }
  };

  return (
    <Screen style={{ maxWidth: 820 }}>
      <PageHeader title="Ajustes y respaldo" subtitle={`${apps.length} postulaciones · ${cvs.length} CVs guardados`} />

      <Card>
        <Row>
          <Icon name="shield" size={22} color={Colors.primary} />
          <H2>Respaldo de tus datos</H2>
        </Row>
        <Muted>
          Tus postulaciones se guardan solo en este dispositivo{Platform.OS === 'web' ? ' (en este navegador)' : ''}. Si borrás los datos del navegador o cambiás de equipo, se pierden. Exportalos cada tanto y guardá el archivo en Drive, en tu mail o en tu computadora.
        </Muted>
        <View style={{ backgroundColor: Colors.surfaceAlt, borderRadius: Radius.md, padding: 12 }}>
          <Body style={{ fontSize: 14, fontFamily: Fonts.bodySemi }}>
            {lastExportAt ? `Último respaldo: ${formatDateTime(lastExportAt)}` : 'Todavía no exportaste tus datos.'}
          </Body>
          {daysWithout !== null && daysWithout > 14 ? (
            <Muted style={{ fontSize: 13, color: Colors.danger }}>Pasaron {daysWithout} días. Te recomendamos exportar ahora.</Muted>
          ) : null}
        </View>
        <Row wrap style={{ marginTop: 6 }}>
          <Button title="Exportar mis datos (.json)" icon="download" onPress={doExport} disabled={!apps.length && !cvs.length} />
          <Button title="Importar respaldo" icon="upload" variant="outline" onPress={importBackup} />
        </Row>
        <Muted style={{ fontSize: 12 }}>
          Con el mismo archivo podés pasar tus datos de la computadora al celular: exportalo en uno e importalo en el otro.
        </Muted>
      </Card>

      <Card style={{ borderColor: '#F5C638', backgroundColor: '#FFFBEE' }}>
        <H2>¿Nos ayudás a mejorarla? 💬</H2>
        <Muted>
          Esta app está en etapa de prueba. Contanos qué te gustó, qué no funcionó o qué te gustaría que tuviera. Se abre tu correo con un mensaje listo para completar.
        </Muted>
        <Row wrap style={{ marginTop: 6 }}>
          <Button title="Enviar comentarios" icon="feedback" variant="accent" onPress={openFeedback} />
        </Row>
        <Muted style={{ fontSize: 12 }}>Si no se abre tu correo, escribinos a {FEEDBACK_EMAIL}</Muted>
      </Card>

      <Card>
        <H2>Exportar a Excel</H2>
        <Muted>Descargá todas tus postulaciones como CSV para abrir en Excel o Google Sheets.</Muted>
        <Button title="Exportar CSV" icon="grid" variant="outline" onPress={exportCSV} disabled={!apps.length} style={{ alignSelf: 'flex-start' }} />
      </Card>

      <Card>
        <H2>Datos de ejemplo</H2>
        <Muted>Cargá algunas postulaciones ficticias para explorar la app.</Muted>
        <Button title="Cargar ejemplos" icon="sparkles" variant="outline" onPress={loadDemo} style={{ alignSelf: 'flex-start' }} />
      </Card>

      <Card>
        <H2>Zona de peligro</H2>
        <Muted>Elimina todas las postulaciones y CVs de este dispositivo. No se puede deshacer.</Muted>
        <View>
          <Button
            title="Borrar todo"
            icon="trash"
            variant="danger"
            style={{ alignSelf: 'flex-start' }}
            onPress={() => confirmAction('Borrar todo', '¿Seguro? Te recomendamos descargar un respaldo antes.', clearAll, 'Borrar todo')}
          />
        </View>
      </Card>

      <Muted style={{ textAlign: 'center', fontSize: 12 }}>Postulaciones · ECR Academy · v{APP_VERSION}</Muted>
    </Screen>
  );
}
