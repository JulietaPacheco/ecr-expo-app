export type Status =
  | 'guardada'
  | 'postulada'
  | 'revision'
  | 'entrevista'
  | 'prueba'
  | 'oferta'
  | 'aceptada'
  | 'rechazada'
  | 'retirada';

export type Source =
  | 'linkedin'
  | 'workday'
  | 'indeed'
  | 'computrabajo'
  | 'bumeran'
  | 'zonajobs'
  | 'greenhouse'
  | 'lever'
  | 'email'
  | 'referido'
  | 'web'
  | 'otro';

export type Modality = 'remoto' | 'hibrido' | 'presencial';

/** Clinical research role family */
export type ClinicalRole = 'cra' | 'cta' | 'coordinador' | 'ctm' | 'data' | 'otro';

export type EventType = 'creada' | 'estado' | 'nota' | 'email' | 'entrevista' | 'seguimiento';

export interface AppEvent {
  id: string;
  /** ISO date-time */
  date: string;
  type: EventType;
  title: string;
  detail?: string;
}

export interface Application {
  id: string;
  company: string;
  role: string;
  /** Clinical research role family (optional) */
  clinicalRole?: ClinicalRole;
  location?: string;
  modality?: Modality;
  salary?: string;
  source: Source;
  jobUrl?: string;
  /** YYYY-MM-DD */
  appliedAt?: string;
  status: Status;
  cvId?: string;
  coverLetter?: boolean;
  contactName?: string;
  contactEmail?: string;
  notes?: string;
  /** YYYY-MM-DD */
  nextFollowUp?: string;
  priority: 1 | 2 | 3;
  events: AppEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface CV {
  id: string;
  name: string;
  targetRole?: string;
  language?: string;
  /** Original file name (if a file was attached) */
  fileName?: string;
  /** Local URI (native) or data URL (web) of the stored file */
  fileUri?: string;
  /** External link, e.g. Google Drive / Canva */
  link?: string;
  notes?: string;
  createdAt: string;
}

export interface BackupFile {
  app: 'ecr-postulaciones';
  version: 1;
  exportedAt: string;
  applications: Application[];
  cvs: CV[];
}
