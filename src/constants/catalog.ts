import type { IconName } from '@/components/icon';
import type { ClinicalRole, EventType, Modality, Source, Status } from '@/types';

export interface StatusInfo {
  label: string;
  color: string;
  bg: string;
  /** true when the process is finished */
  closed: boolean;
}

export const STATUS_ORDER: Status[] = [
  'guardada',
  'postulada',
  'revision',
  'entrevista',
  'prueba',
  'oferta',
  'aceptada',
  'rechazada',
  'retirada',
];

export const STATUS: Record<Status, StatusInfo> = {
  guardada: { label: 'Guardada', color: '#5E5568', bg: '#ECE8F0', closed: false },
  postulada: { label: 'Postulada', color: '#3B5BA9', bg: '#E3EAF8', closed: false },
  revision: { label: 'En revisión', color: '#7A5AA8', bg: '#EEE6F7', closed: false },
  entrevista: { label: 'Entrevista', color: '#A36A00', bg: '#FDF1CF', closed: false },
  prueba: { label: 'Prueba técnica', color: '#B0561F', bg: '#FBE6D8', closed: false },
  oferta: { label: 'Oferta', color: '#1F7A4D', bg: '#DDF2E6', closed: false },
  aceptada: { label: 'Aceptada', color: '#16603C', bg: '#CBEBD8', closed: true },
  rechazada: { label: 'Rechazada', color: '#B23A35', bg: '#F8E0DF', closed: true },
  retirada: { label: 'Retirada', color: '#6E6276', bg: '#EAE6EC', closed: true },
};

/** Columns shown in the pipeline board */
export const BOARD_COLUMNS: Status[] = [
  'guardada',
  'postulada',
  'revision',
  'entrevista',
  'prueba',
  'oferta',
  'rechazada',
];

export const SOURCES: Record<Source, string> = {
  linkedin: 'LinkedIn',
  workday: 'Workday',
  indeed: 'Indeed',
  computrabajo: 'Computrabajo',
  bumeran: 'Bumeran',
  zonajobs: 'ZonaJobs',
  greenhouse: 'Greenhouse',
  lever: 'Lever',
  email: 'Email',
  referido: 'Referido',
  web: 'Web de la empresa',
  otro: 'Otro',
};

export const MODALITIES: Record<Modality, string> = {
  remoto: 'Remoto',
  hibrido: 'Híbrido',
  presencial: 'Presencial',
};

export const EVENT_TYPES: Record<EventType, { label: string; icon: IconName }> = {
  creada: { label: 'Creada', icon: 'add-circle' },
  estado: { label: 'Cambio de estado', icon: 'swap' },
  nota: { label: 'Nota', icon: 'file-text' },
  email: { label: 'Email', icon: 'mail' },
  entrevista: { label: 'Entrevista', icon: 'people' },
  seguimiento: { label: 'Seguimiento', icon: 'send' },
};

export const CLINICAL_ROLES: Record<ClinicalRole, string> = {
  cra: 'CRA',
  cta: 'CTA',
  coordinador: 'Coordinador/a de estudios',
  ctm: 'CTM / Project Manager',
  data: 'Data',
  otro: 'Otro',
};

export const PRIORITIES: Record<1 | 2 | 3, string> = { 1: 'Alta', 2: 'Media', 3: 'Baja' };
