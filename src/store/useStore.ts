import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { STATUS } from '@/constants/catalog';
import { uid } from '@/lib/id';
import { addDays, today } from '@/lib/dates';
import type { AppEvent, Application, BackupFile, CV, Status } from '@/types';

export type ApplicationInput = Omit<Application, 'id' | 'events' | 'createdAt' | 'updatedAt'>;

interface State {
  applications: Application[];
  cvs: CV[];
  hydrated: boolean;
  /** ISO date-time of the last JSON export */
  lastExportAt?: string;
  /** ISO date until which the backup reminder stays hidden */
  backupSnoozedUntil?: string;

  addApplication: (input: ApplicationInput, extraEvents?: Omit<AppEvent, 'id'>[]) => string;
  updateApplication: (id: string, patch: Partial<ApplicationInput>) => void;
  setStatus: (id: string, status: Status, note?: string) => void;
  deleteApplication: (id: string) => void;
  addEvent: (id: string, event: Omit<AppEvent, 'id'>) => void;
  deleteEvent: (id: string, eventId: string) => void;
  importApplications: (rows: Partial<ApplicationInput>[]) => number;

  addCV: (cv: Omit<CV, 'id' | 'createdAt'>) => string;
  updateCV: (id: string, patch: Partial<CV>) => void;
  deleteCV: (id: string) => void;

  restoreBackup: (data: BackupFile, mode: 'replace' | 'merge') => void;
  loadDemo: () => void;
  clearAll: () => void;
  markExported: () => void;
  snoozeBackupReminder: (days: number) => void;
}

const nowISO = () => new Date().toISOString();

/** Default follow-up suggestion when an application moves to a status */
export function suggestedFollowUp(status: Status): string | undefined {
  switch (status) {
    case 'postulada':
      return addDays(today(), 7);
    case 'revision':
    case 'prueba':
      return addDays(today(), 5);
    case 'entrevista':
      return addDays(today(), 3);
    case 'oferta':
      return addDays(today(), 2);
    default:
      return undefined;
  }
}

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      applications: [],
      cvs: [],
      hydrated: false,

      addApplication: (input, extraEvents = []) => {
        const id = uid();
        const ts = nowISO();
        const events: AppEvent[] = [
          { id: uid(), date: ts, type: 'creada', title: `Registrada como "${STATUS[input.status].label}"` },
          ...extraEvents.map((e) => ({ ...e, id: uid() })),
        ];
        const app: Application = { ...input, id, events, createdAt: ts, updatedAt: ts };
        set({ applications: [app, ...get().applications] });
        return id;
      },

      updateApplication: (id, patch) => {
        set({
          applications: get().applications.map((a) => {
            if (a.id !== id) return a;
            const events = [...a.events];
            if (patch.status && patch.status !== a.status) {
              events.push({
                id: uid(),
                date: nowISO(),
                type: 'estado',
                title: `${STATUS[a.status].label} → ${STATUS[patch.status].label}`,
              });
            }
            return { ...a, ...patch, events, updatedAt: nowISO() };
          }),
        });
      },

      setStatus: (id, status, note) => {
        const app = get().applications.find((a) => a.id === id);
        if (!app || app.status === status) return;
        const closed = STATUS[status].closed || status === 'rechazada';
        set({
          applications: get().applications.map((a) =>
            a.id === id
              ? {
                  ...a,
                  status,
                  appliedAt: a.appliedAt ?? (status !== 'guardada' ? today() : undefined),
                  nextFollowUp: closed ? undefined : suggestedFollowUp(status) ?? a.nextFollowUp,
                  updatedAt: nowISO(),
                  events: [
                    ...a.events,
                    {
                      id: uid(),
                      date: nowISO(),
                      type: 'estado',
                      title: `${STATUS[a.status].label} → ${STATUS[status].label}`,
                      detail: note,
                    },
                  ],
                }
              : a,
          ),
        });
      },

      deleteApplication: (id) => set({ applications: get().applications.filter((a) => a.id !== id) }),

      addEvent: (id, event) =>
        set({
          applications: get().applications.map((a) =>
            a.id === id ? { ...a, events: [...a.events, { ...event, id: uid() }], updatedAt: nowISO() } : a,
          ),
        }),

      deleteEvent: (id, eventId) =>
        set({
          applications: get().applications.map((a) =>
            a.id === id ? { ...a, events: a.events.filter((e) => e.id !== eventId) } : a,
          ),
        }),

      importApplications: (rows) => {
        const ts = nowISO();
        const apps: Application[] = rows.map((r) => ({
          company: r.company ?? 'Sin empresa',
          role: r.role ?? 'Sin puesto',
          status: r.status ?? 'postulada',
          source: r.source ?? 'otro',
          priority: r.priority ?? 2,
          ...r,
          id: uid(),
          createdAt: ts,
          updatedAt: ts,
          events: [{ id: uid(), date: ts, type: 'creada', title: 'Importada desde CSV' }],
        }));
        set({ applications: [...apps, ...get().applications] });
        return apps.length;
      },

      addCV: (cv) => {
        const id = uid();
        set({ cvs: [{ ...cv, id, createdAt: nowISO() }, ...get().cvs] });
        return id;
      },
      updateCV: (id, patch) => set({ cvs: get().cvs.map((c) => (c.id === id ? { ...c, ...patch } : c)) }),
      deleteCV: (id) =>
        set({
          cvs: get().cvs.filter((c) => c.id !== id),
          applications: get().applications.map((a) => (a.cvId === id ? { ...a, cvId: undefined } : a)),
        }),

      restoreBackup: (data, mode) => {
        if (mode === 'replace') {
          set({ applications: data.applications ?? [], cvs: data.cvs ?? [] });
          return;
        }
        const appIds = new Set(get().applications.map((a) => a.id));
        const cvIds = new Set(get().cvs.map((c) => c.id));
        set({
          applications: [...get().applications, ...(data.applications ?? []).filter((a) => !appIds.has(a.id))],
          cvs: [...get().cvs, ...(data.cvs ?? []).filter((c) => !cvIds.has(c.id))],
        });
      },

      loadDemo: () => {
        const demo = buildDemo();
        set({ applications: [...demo.applications, ...get().applications], cvs: [...demo.cvs, ...get().cvs] });
      },

      clearAll: () => set({ applications: [], cvs: [] }),

      markExported: () => set({ lastExportAt: nowISO(), backupSnoozedUntil: undefined }),
      snoozeBackupReminder: (days) => set({ backupSnoozedUntil: addDays(today(), days) }),
    }),
    {
      name: 'ecr-postulaciones-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({
        applications: s.applications,
        cvs: s.cvs,
        lastExportAt: s.lastExportAt,
        backupSnoozedUntil: s.backupSnoozedUntil,
      }),
      onRehydrateStorage: () => () => {
        useStore.setState({ hydrated: true });
      },
    },
  ),
);

function buildDemo(): { applications: Application[]; cvs: CV[] } {
  const ts = nowISO();
  const cvA: CV = { id: uid(), name: 'CV CRA – Español', targetRole: 'CRA / Monitor', language: 'Español', createdAt: ts };
  const cvB: CV = { id: uid(), name: 'CV CTA – English', targetRole: 'CTA', language: 'Inglés', createdAt: ts };
  const mk = (
    company: string,
    role: string,
    status: Status,
    daysAgo: number,
    extra: Partial<Application> = {},
  ): Application => {
    const applied = addDays(today(), -daysAgo);
    return {
      id: uid(),
      company,
      role,
      status,
      source: 'linkedin',
      priority: 2,
      appliedAt: status === 'guardada' ? undefined : applied,
      nextFollowUp: STATUS[status].closed ? undefined : addDays(applied, 7 + Math.floor(daysAgo / 3)),
      createdAt: ts,
      updatedAt: ts,
      events: [{ id: uid(), date: new Date(Date.now() - daysAgo * 86400000).toISOString(), type: 'creada', title: 'Ejemplo de demostración' }],
      ...extra,
    };
  };
  return {
    cvs: [cvA, cvB],
    applications: [
      mk('IQVIA', 'Clinical Research Associate I', 'entrevista', 9, { clinicalRole: 'cra', cvId: cvA.id, source: 'workday', modality: 'hibrido', location: 'Buenos Aires', priority: 1 }),
      mk('Parexel', 'Clinical Trial Assistant', 'postulada', 4, { clinicalRole: 'cta', cvId: cvB.id, source: 'workday', modality: 'remoto' }),
      mk('Syneos Health', 'Site Activation Specialist', 'revision', 12, { clinicalRole: 'otro', cvId: cvA.id, source: 'linkedin' }),
      mk('ICON plc', 'CTA – Start Up', 'rechazada', 20, { clinicalRole: 'cta', cvId: cvB.id, source: 'email' }),
      mk('Fortrea', 'Data Coordinator', 'guardada', 1, { clinicalRole: 'data', source: 'web', priority: 3 }),
      mk('PPD', 'In-House CRA', 'prueba', 15, { clinicalRole: 'cra', cvId: cvA.id, source: 'referido', contactName: 'María G.', priority: 1 }),
    ],
  };
}
