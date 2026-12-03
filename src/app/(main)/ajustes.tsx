import { Platform, View } from 'react-native';

import { Button, Card, confirmAction, H2, Muted, notify, PageHeader, Row, Screen } from '@/components/ui';
import { applicationsToCSV } from '@/lib/csv';
import { today } from '@/lib/dates';
import { exportTextFile, pickTextFile } from '@/lib/files';
import { useStore } from '@/store/useStore';
import type { BackupFile } from '@/types';

export default function Settings() {
  const apps = useStore((s) => s.applications);
  const cvs = useStore((s) => s.cvs);
  const { restoreBackup, clearAll, loadDemo } = useStore.getState();

  const exportBackup = async () => {
    const data: BackupFile = { app: 'ecr-postulaciones', version: 1, exportedAt: new Date().toISOString(), applications: apps, cvs };
    await exportTextFile(`postulaciones-respaldo-${today()}.json`, JSON.stringify(data, null, 2), 'application/json');
  };

  const exportCSV = async () => {
    await exportTextFile(`postulaciones-${today()}.csv`, applicationsToCSV(apps, cvs), 'text/csv');
  };

  const importBackup = async () => {
    try {
      const content = await pickTextFile(['application/json', '*/*']);
      if (!content) return;
      const data = JSON.parse(content) as BackupFile;
      if (data.app !== 'ecr-postulaciones' || !Array.isArray(data.applications)) {
        notify('Archivo no válido', 'Elegí un respaldo .json exportado desde esta app.');
        return;
      }
      confirmAction(
        'Restaurar respaldo',
        `El respaldo tiene ${data.applications.length} postulaciones y ${data.cvs?.length ?? 0} CVs. Se van a sumar a tus datos actuales (sin duplicar).`,
        () => {
          restoreBackup(data, 'merge');
          notify('Respaldo restaurado');
        },
        'Restaurar',
      );
    } catch (e) {
      notify('No se pudo leer el respaldo', String(e));
    }
  };

  return (
    <Screen style={{ maxWidth: 820 }}>
      <PageHeader title="Ajustes y respaldo" subtitle={`${apps.length} postulaciones · ${cvs.length} CVs guardados`} />

      <Card>
        <H2>Tus datos</H2>
        <Muted>
          Por ahora todo se guarda solo en este dispositivo{Platform.OS === 'web' ? ' (en este navegador)' : ''}, sin cuentas ni servidores. Hacé un respaldo de vez en cuando para no perder nada o para pasar tus datos de la computadora al celular.
        </Muted>
        <Row wrap style={{ marginTop: 6 }}>
          <Button title="Descargar respaldo (.json)" icon="download-outline" onPress={exportBackup} />
          <Button title="Restaurar respaldo" icon="push-outline" variant="outline" onPress={importBackup} />
        </Row>
      </Card>

      <Card>
        <H2>Exportar a Excel</H2>
        <Muted>Descargá todas tus postulaciones como CSV para abrir en Excel o Google Sheets.</Muted>
        <Button title="Exportar CSV" icon="grid-outline" variant="outline" onPress={exportCSV} disabled={!apps.length} style={{ alignSelf: 'flex-start' }} />
      </Card>

      <Card>
        <H2>Datos de ejemplo</H2>
        <Muted>Cargá algunas postulaciones ficticias para explorar la app.</Muted>
        <Button title="Cargar ejemplos" icon="sparkles-outline" variant="outline" onPress={loadDemo} style={{ alignSelf: 'flex-start' }} />
      </Card>

      <Card>
        <H2>Zona de peligro</H2>
        <Muted>Elimina todas las postulaciones y CVs de este dispositivo. No se puede deshacer.</Muted>
        <View>
          <Button
            title="Borrar todo"
            icon="trash-outline"
            variant="danger"
            style={{ alignSelf: 'flex-start' }}
            onPress={() => confirmAction('Borrar todo', '¿Seguro? Te recomendamos descargar un respaldo antes.', clearAll, 'Borrar todo')}
          />
        </View>
      </Card>

      <Muted style={{ textAlign: 'center', fontSize: 12 }}>Postulaciones · ECR Academy · v1.0.0</Muted>
    </Screen>
  );
}
