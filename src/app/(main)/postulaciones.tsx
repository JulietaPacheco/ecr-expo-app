import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { ApplicationCard } from '@/components/application-card';
import { Button, Card, Chip, Empty, Field, Muted, PageHeader, Row, Screen, useIsDesktop } from '@/components/ui';
import { STATUS, STATUS_ORDER } from '@/constants/catalog';
import { useStore } from '@/store/useStore';
import type { Status } from '@/types';

type Sort = 'reciente' | 'fecha' | 'seguimiento' | 'empresa';
const SORTS: { value: Sort; label: string }[] = [
  { value: 'reciente', label: 'Actividad reciente' },
  { value: 'fecha', label: 'Fecha de postulación' },
  { value: 'seguimiento', label: 'Próximo seguimiento' },
  { value: 'empresa', label: 'Empresa A-Z' },
];

export default function ApplicationsList() {
  const apps = useStore((s) => s.applications);
  const cvs = useStore((s) => s.cvs);
  const desktop = useIsDesktop();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<Status | 'activas' | 'todas'>('activas');
  const [cvId, setCvId] = useState<string | undefined>();
  const [sort, setSort] = useState<Sort>('reciente');

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    let list = apps.filter((a) => {
      if (status === 'activas' && (STATUS[a.status].closed || a.status === 'rechazada')) return false;
      if (status !== 'activas' && status !== 'todas' && a.status !== status) return false;
      if (cvId && a.cvId !== cvId) return false;
      if (!term) return true;
      return [a.company, a.role, a.location, a.notes, a.contactName].some((f) => f?.toLowerCase().includes(term));
    });
    list = [...list].sort((a, b) => {
      switch (sort) {
        case 'fecha':
          return (b.appliedAt ?? '').localeCompare(a.appliedAt ?? '');
        case 'seguimiento':
          return (a.nextFollowUp ?? '9999').localeCompare(b.nextFollowUp ?? '9999');
        case 'empresa':
          return a.company.localeCompare(b.company);
        default:
          return b.updatedAt.localeCompare(a.updatedAt);
      }
    });
    return list;
  }, [apps, q, status, cvId, sort]);

  const count = (s: Status) => apps.filter((a) => a.status === s).length;

  return (
    <Screen>
      <PageHeader
        title="Postulaciones"
        subtitle={`${apps.length} en total`}
        right={desktop ? <Button title="Nueva" icon="add" onPress={() => router.push('/postulacion/editar')} /> : undefined}
      />
      <Field placeholder="Buscar por empresa, puesto, contacto, notas…" value={q} onChangeText={setQ} />
      <Row wrap style={{ gap: 6 }}>
        <Chip label="Activas" selected={status === 'activas'} onPress={() => setStatus('activas')} />
        <Chip label="Todas" selected={status === 'todas'} onPress={() => setStatus('todas')} />
        {STATUS_ORDER.filter((s) => count(s) > 0).map((s) => (
          <Chip
            key={s}
            label={`${STATUS[s].label} (${count(s)})`}
            selected={status === s}
            color={STATUS[s].color}
            bg={STATUS[s].bg}
            onPress={() => setStatus(s)}
          />
        ))}
      </Row>
      <Row wrap style={{ gap: 6 }}>
        <Muted style={{ fontSize: 13 }}>Ordenar:</Muted>
        {SORTS.map((s) => (
          <Chip key={s.value} label={s.label} selected={sort === s.value} onPress={() => setSort(s.value)} />
        ))}
      </Row>
      {cvs.length > 0 && (
        <Row wrap style={{ gap: 6 }}>
          <Muted style={{ fontSize: 13 }}>CV enviado:</Muted>
          {cvs.map((c) => (
            <Chip key={c.id} label={c.name} icon="document-text-outline" selected={cvId === c.id} onPress={() => setCvId(cvId === c.id ? undefined : c.id)} />
          ))}
        </Row>
      )}

      {filtered.length === 0 ? (
        <Card>
          <Empty
            icon="search-outline"
            title={apps.length ? 'Sin resultados' : 'Todavía no hay postulaciones'}
            text={apps.length ? 'Probá cambiando los filtros o la búsqueda.' : 'Creá tu primera postulación con el botón +.'}
          />
        </Card>
      ) : (
        <View style={{ flexDirection: desktop ? 'row' : 'column', flexWrap: 'wrap', gap: 12 }}>
          {filtered.map((a) => (
            <View key={a.id} style={desktop ? { flexBasis: '48%', flexGrow: 1 } : undefined}>
              <ApplicationCard app={a} />
            </View>
          ))}
        </View>
      )}
    </Screen>
  );
}
