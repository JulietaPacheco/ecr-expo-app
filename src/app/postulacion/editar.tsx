import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Switch, View } from 'react-native';

import { DateField } from '@/components/date-field';
import { Button, Card, ChipSelect, Field, H2, Muted, Row, Screen, useIsDesktop } from '@/components/ui';
import { CLINICAL_ROLES, MODALITIES, PRIORITIES, SOURCES, STATUS, STATUS_ORDER } from '@/constants/catalog';
import { Colors } from '@/constants/theme';
import { isValidISODate, today } from '@/lib/dates';
import { parseJobUrl } from '@/lib/parsers';
import { ApplicationInput, suggestedFollowUp, useStore } from '@/store/useStore';
import type { AppEvent, ClinicalRole, Modality, Source, Status } from '@/types';

type Params = {
  id?: string;
  company?: string;
  role?: string;
  source?: string;
  jobUrl?: string;
  status?: string;
  contactName?: string;
  contactEmail?: string;
  notes?: string;
  emailSummary?: string;
  emailSubject?: string;
};

export default function EditApplication() {
  const params = useLocalSearchParams<Params>();
  const existing = useStore((s) => s.applications.find((a) => a.id === params.id));
  const cvs = useStore((s) => s.cvs);
  const addApplication = useStore((s) => s.addApplication);
  const updateApplication = useStore((s) => s.updateApplication);
  const desktop = useIsDesktop();

  const initialStatus = (existing?.status ?? (params.status as Status | undefined) ?? 'postulada') as Status;
  const [form, setForm] = useState<ApplicationInput>(() => ({
    company: existing?.company ?? params.company ?? '',
    role: existing?.role ?? params.role ?? '',
    clinicalRole: existing?.clinicalRole,
    location: existing?.location,
    modality: existing?.modality,
    salary: existing?.salary,
    source: existing?.source ?? (params.source as Source | undefined) ?? 'linkedin',
    jobUrl: existing?.jobUrl ?? params.jobUrl,
    appliedAt: existing ? existing.appliedAt : initialStatus === 'guardada' ? undefined : today(),
    status: initialStatus,
    cvId: existing?.cvId ?? (cvs.length === 1 ? cvs[0].id : undefined),
    coverLetter: existing?.coverLetter ?? false,
    contactName: existing?.contactName ?? params.contactName,
    contactEmail: existing?.contactEmail ?? params.contactEmail,
    notes: existing?.notes ?? params.notes,
    nextFollowUp: existing ? existing.nextFollowUp : suggestedFollowUp(initialStatus),
    priority: existing?.priority ?? 2,
  }));
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = <K extends keyof ApplicationInput>(k: K, v: ApplicationInput[K]) => setForm((f) => ({ ...f, [k]: v }));

  const onUrlBlur = () => {
    if (!form.jobUrl) return;
    const parsed = parseJobUrl(form.jobUrl);
    if (!parsed) return;
    setForm((f) => ({
      ...f,
      source: f.source === 'linkedin' || f.source === 'otro' || f.source === 'web' ? parsed.source : f.source,
      company: f.company || parsed.company || '',
      role: f.role || parsed.role || '',
    }));
  };

  const save = () => {
    const e: Record<string, string> = {};
    if (!form.company.trim()) e.company = 'Ingresá la empresa';
    if (!form.role.trim()) e.role = 'Ingresá el puesto';
    if (form.appliedAt && !isValidISODate(form.appliedAt)) e.appliedAt = 'Fecha inválida';
    if (form.nextFollowUp && !isValidISODate(form.nextFollowUp)) e.nextFollowUp = 'Fecha inválida';
    setErrors(e);
    if (Object.keys(e).length) return;

    const clean: ApplicationInput = {
      ...form,
      company: form.company.trim(),
      role: form.role.trim(),
      jobUrl: form.jobUrl?.trim() || undefined,
      location: form.location?.trim() || undefined,
      salary: form.salary?.trim() || undefined,
      contactName: form.contactName?.trim() || undefined,
      contactEmail: form.contactEmail?.trim() || undefined,
      notes: form.notes?.trim() || undefined,
    };

    if (existing) {
      updateApplication(existing.id, clean);
      router.back();
    } else {
      const extra: Omit<AppEvent, 'id'>[] = [];
      if (params.emailSummary) {
        extra.push({ date: new Date().toISOString(), type: 'email', title: params.emailSubject || 'Email importado', detail: params.emailSummary });
      }
      const id = addApplication(clean, extra);
      router.replace({ pathname: '/postulacion/[id]', params: { id } });
    }
  };

  const half = desktop ? { flex: 1 } : undefined;

  return (
    <Screen style={{ maxWidth: 860 }}>
      <Stack.Screen options={{ title: existing ? 'Editar postulación' : 'Nueva postulación' }} />

      <Card>
        <H2>Puesto</H2>
        <Field
          label="Link de la oferta (opcional)"
          placeholder="Pegá el link de Workday, LinkedIn, Greenhouse…"
          value={form.jobUrl ?? ''}
          onChangeText={(t) => set('jobUrl', t)}
          onBlur={onUrlBlur}
          autoCapitalize="none"
          keyboardType="url"
          hint="Al salir del campo intentamos completar empresa, puesto y fuente."
        />
        <View style={{ flexDirection: desktop ? 'row' : 'column', gap: 12 }}>
          <Field style={half} label="Empresa *" value={form.company} onChangeText={(t) => set('company', t)} error={errors.company} placeholder="Ej: IQVIA" />
          <Field style={half} label="Puesto *" value={form.role} onChangeText={(t) => set('role', t)} error={errors.role} placeholder="Ej: Clinical Research Associate" />
        </View>
        <View style={{ flexDirection: desktop ? 'row' : 'column', gap: 12 }}>
          <Field style={half} label="Ubicación" value={form.location ?? ''} onChangeText={(t) => set('location', t)} placeholder="Ciudad / país" />
          <Field style={half} label="Salario / rango" value={form.salary ?? ''} onChangeText={(t) => set('salary', t)} placeholder="Opcional" />
        </View>
        <ChipSelect<ClinicalRole>
          label="Rol (investigación clínica)"
          allowEmpty
          value={form.clinicalRole}
          onChange={(v) => set('clinicalRole', v)}
          options={(Object.keys(CLINICAL_ROLES) as ClinicalRole[]).map((r) => ({ value: r, label: CLINICAL_ROLES[r] }))}
        />
        <ChipSelect<Modality>
          label="Modalidad"
          allowEmpty
          value={form.modality}
          onChange={(v) => set('modality', v)}
          options={(Object.keys(MODALITIES) as Modality[]).map((m) => ({ value: m, label: MODALITIES[m] }))}
        />
        <ChipSelect<Source>
          label="¿Dónde te postulaste?"
          value={form.source}
          onChange={(v) => v && set('source', v)}
          options={(Object.keys(SOURCES) as Source[]).map((s) => ({ value: s, label: SOURCES[s] }))}
        />
      </Card>

      <Card>
        <H2>Estado y seguimiento</H2>
        <ChipSelect<Status>
          label="Estado"
          value={form.status}
          onChange={(v) => {
            if (!v) return;
            setForm((f) => ({
              ...f,
              status: v,
              appliedAt: f.appliedAt ?? (v !== 'guardada' ? today() : undefined),
              nextFollowUp: STATUS[v].closed || v === 'rechazada' ? undefined : f.nextFollowUp ?? suggestedFollowUp(v),
            }));
          }}
          options={STATUS_ORDER.map((s) => ({ value: s, label: STATUS[s].label, color: STATUS[s].color, bg: STATUS[s].bg }))}
        />
        <View style={{ flexDirection: desktop ? 'row' : 'column', gap: 16 }}>
          <View style={half}>
            <DateField label="Fecha de postulación" value={form.appliedAt} onChange={(v) => set('appliedAt', v)} />
          </View>
          <View style={half}>
            <DateField
              label="Próximo seguimiento"
              value={form.nextFollowUp}
              onChange={(v) => set('nextFollowUp', v)}
              quick={[
                { label: '+3 días', days: 3 },
                { label: '+1 semana', days: 7 },
                { label: '+2 semanas', days: 14 },
              ]}
            />
          </View>
        </View>
        <ChipSelect<1 | 2 | 3>
          label="Prioridad"
          value={form.priority}
          onChange={(v) => v && set('priority', v)}
          options={([1, 2, 3] as const).map((p) => ({ value: p, label: PRIORITIES[p] }))}
        />
      </Card>

      <Card>
        <H2>Documentos enviados</H2>
        {cvs.length === 0 ? (
          <Row wrap>
            <Muted style={{ flex: 1 }}>Todavía no cargaste versiones de tu CV.</Muted>
            <Button small variant="outline" title="Agregar CV" icon="add" onPress={() => router.push('/cv/editar')} />
          </Row>
        ) : (
          <ChipSelect<string>
            label="¿Qué CV enviaste?"
            allowEmpty
            value={form.cvId}
            onChange={(v) => set('cvId', v)}
            options={cvs.map((c) => ({ value: c.id, label: c.name }))}
          />
        )}
        <Row style={{ justifyContent: 'space-between', marginTop: 4 }}>
          <Muted>Envié carta de presentación</Muted>
          <Switch
            value={!!form.coverLetter}
            onValueChange={(v) => set('coverLetter', v)}
            trackColor={{ true: Colors.lilacBorder, false: Colors.border }}
            thumbColor={form.coverLetter ? Colors.primary : '#f4f3f4'}
          />
        </Row>
      </Card>

      <Card>
        <H2>Contacto y notas</H2>
        <View style={{ flexDirection: desktop ? 'row' : 'column', gap: 12 }}>
          <Field style={half} label="Recruiter / contacto" value={form.contactName ?? ''} onChangeText={(t) => set('contactName', t)} />
          <Field
            style={half}
            label="Email del contacto"
            value={form.contactEmail ?? ''}
            onChangeText={(t) => set('contactEmail', t)}
            autoCapitalize="none"
            keyboardType="email-address"
          />
        </View>
        <Field label="Notas" multiline value={form.notes ?? ''} onChangeText={(t) => set('notes', t)} placeholder="Requisitos, preguntas de la entrevista, impresiones…" />
      </Card>

      <Row style={{ justifyContent: 'flex-end' }}>
        <Button title="Cancelar" variant="outline" onPress={() => router.back()} />
        <Button title={existing ? 'Guardar cambios' : 'Crear postulación'} icon="check" onPress={save} />
      </Row>
    </Screen>
  );
}
