import { CLINICAL_ROLES, MODALITIES, SOURCES, STATUS } from '@/constants/catalog';
import type { Application, ClinicalRole, CV, Modality, Source, Status } from '@/types';

const HEADERS = [
  'Empresa',
  'Puesto',
  'Rol',
  'Estado',
  'Fecha de postulación',
  'Fuente',
  'Ubicación',
  'Modalidad',
  'Salario',
  'Link',
  'CV enviado',
  'Carta de presentación',
  'Contacto',
  'Email de contacto',
  'Próximo seguimiento',
  'Notas',
];

function esc(v: unknown): string {
  const s = v === undefined || v === null ? '' : String(v);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function applicationsToCSV(apps: Application[], cvs: CV[]): string {
  const cvName = (id?: string) => cvs.find((c) => c.id === id)?.name ?? '';
  const rows = apps.map((a) =>
    [
      a.company,
      a.role,
      a.clinicalRole ? CLINICAL_ROLES[a.clinicalRole] : '',
      STATUS[a.status].label,
      a.appliedAt,
      SOURCES[a.source],
      a.location,
      a.modality ? MODALITIES[a.modality] : '',
      a.salary,
      a.jobUrl,
      cvName(a.cvId),
      a.coverLetter ? 'Sí' : 'No',
      a.contactName,
      a.contactEmail,
      a.nextFollowUp,
      a.notes,
    ]
      .map(esc)
      .join(','),
  );
  // BOM so Excel opens accents correctly
  return '﻿' + [HEADERS.join(','), ...rows].join('\n');
}

/** Minimal RFC4180 parser supporting , or ; separators */
export function parseCSV(text: string): string[][] {
  const src = text.replace(/^﻿/, '');
  const firstLine = src.split('\n')[0] ?? '';
  const sep = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') inQuotes = false;
      else cell += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === sep) {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(cell);
      if (row.some((c) => c.trim() !== '')) rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== '')) rows.push(row);
  return rows;
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

function findKey<T extends string>(map: Record<T, string>, value: string): T | undefined {
  const v = norm(value);
  if (!v) return undefined;
  return (Object.keys(map) as T[]).find((k) => norm(k) === v || norm(map[k]) === v);
}

function findStatus(value: string): Status | undefined {
  const v = norm(value);
  if (!v) return undefined;
  return (Object.keys(STATUS) as Status[]).find((k) => norm(k) === v || norm(STATUS[k].label) === v);
}

function toISO(value: string): string | undefined {
  const v = value.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10);
  const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/.exec(v);
  if (m) {
    const y = m[3].length === 2 ? `20${m[3]}` : m[3];
    return `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  }
  return undefined;
}

export type ImportedRow = Partial<Application> & { company: string; role: string };

/**
 * Converts CSV rows (with header) into partial applications.
 * Accepts the app's own export format plus common column names (es/en).
 */
export function csvToApplications(text: string): ImportedRow[] {
  const rows = parseCSV(text);
  if (rows.length < 2) return [];
  const header = rows[0].map(norm);
  const col = (...names: string[]) => header.findIndex((h) => names.some((n) => h === n || h.includes(n)));
  const idx = {
    company: col('empresa', 'company', 'compania'),
    role: col('puesto', 'role', 'position', 'cargo', 'titulo', 'title'),
    clinicalRole: header.findIndex((h) => h === 'rol' || h === 'rol clinico'),
    status: col('estado', 'status'),
    applied: col('fecha de postulacion', 'fecha', 'date', 'applied'),
    source: col('fuente', 'source', 'plataforma'),
    location: col('ubicacion', 'location', 'ciudad'),
    modality: col('modalidad', 'modality', 'remote'),
    salary: col('salario', 'salary', 'sueldo'),
    url: col('link', 'url'),
    contact: col('contacto', 'contact', 'recruiter'),
    contactEmail: col('email de contacto', 'email', 'mail'),
    followUp: col('proximo seguimiento', 'follow'),
    notes: col('notas', 'notes', 'comentarios'),
  };
  const get = (r: string[], i: number) => (i >= 0 ? (r[i] ?? '').trim() : '');
  return rows
    .slice(1)
    .map((r): ImportedRow | null => {
      const company = get(r, idx.company);
      const role = get(r, idx.role);
      if (!company && !role) return null;
      return {
        company: company || 'Sin empresa',
        role: role || 'Sin puesto',
        clinicalRole: findKey<ClinicalRole>(CLINICAL_ROLES, get(r, idx.clinicalRole)),
        status: findStatus(get(r, idx.status)) ?? 'postulada',
        appliedAt: toISO(get(r, idx.applied)),
        source: findKey<Source>(SOURCES, get(r, idx.source)) ?? 'otro',
        location: get(r, idx.location) || undefined,
        modality: findKey<Modality>(MODALITIES, get(r, idx.modality)),
        salary: get(r, idx.salary) || undefined,
        jobUrl: get(r, idx.url) || undefined,
        contactName: get(r, idx.contact) || undefined,
        contactEmail: idx.contactEmail !== idx.contact ? get(r, idx.contactEmail) || undefined : undefined,
        nextFollowUp: toISO(get(r, idx.followUp)),
        notes: get(r, idx.notes) || undefined,
      };
    })
    .filter((x): x is ImportedRow => x !== null);
}
