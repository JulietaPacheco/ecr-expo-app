import type { Application, Source, Status } from '@/types';

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

const COMMON_SUBDOMAINS = new Set(['www', 'careers', 'jobs', 'empleos', 'trabajos', 'talent', 'apply', 'boards', 'job-boards']);

export function titleCase(s: string): string {
  return s
    .replace(/[-_+]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .map((w) => (w.length <= 3 && w === w.toUpperCase() ? w : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
    .join(' ');
}

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

/* ------------------------------------------------------------------ */
/* Job URL parsing (Workday, LinkedIn, Greenhouse, Lever, etc.)       */
/* ------------------------------------------------------------------ */

export interface ParsedJobUrl {
  source: Source;
  company?: string;
  role?: string;
  jobUrl: string;
}

export function parseJobUrl(raw: string): ParsedJobUrl | null {
  const text = raw.trim();
  if (!text) return null;
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();
  if (!host.includes('.')) return null;
  const parts = url.pathname.split('/').filter(Boolean).map(safeDecode);
  const result: ParsedJobUrl = { source: 'web', jobUrl: url.toString() };

  // Workday: https://acme.wd5.myworkdayjobs.com/en-US/Careers/job/Buenos-Aires/Clinical-Research-Associate_JR-1234
  if (host.includes('myworkdayjobs.com') || host.includes('myworkday.com') || host.includes('workday')) {
    result.source = 'workday';
    const sub = host.split('.')[0];
    if (sub && !COMMON_SUBDOMAINS.has(sub)) {
      // Prefer the original casing if the career-site segment repeats the name (e.g. /en-US/IQVIA/...)
      result.company = parts.find((p) => p.toLowerCase() === sub) ?? titleCase(sub);
    }
    const jobIdx = parts.indexOf('job');
    const slug = jobIdx >= 0 ? parts[parts.length - 1] : undefined;
    if (slug && jobIdx < parts.length - 1) {
      result.role = titleCase(slug.replace(/_[A-Za-z]*-?\d[\w-]*$/, ''));
    }
    return result;
  }

  // LinkedIn: /jobs/view/clinical-research-associate-at-iqvia-3912345678
  if (host.endsWith('linkedin.com')) {
    result.source = 'linkedin';
    const viewIdx = parts.indexOf('view');
    const slug = viewIdx >= 0 ? parts[viewIdx + 1] : undefined;
    if (slug && /-at-/.test(slug)) {
      const clean = slug.replace(/-\d+$/, '');
      const at = clean.lastIndexOf('-at-');
      result.role = titleCase(clean.slice(0, at));
      result.company = titleCase(clean.slice(at + 4));
    }
    return result;
  }

  // Greenhouse: boards.greenhouse.io/acme/jobs/123
  if (host.includes('greenhouse.io')) {
    result.source = 'greenhouse';
    if (parts[0] && parts[0] !== 'embed') result.company = titleCase(parts[0]);
    const forParam = url.searchParams.get('for');
    if (forParam) result.company = titleCase(forParam);
    return result;
  }

  // Lever: jobs.lever.co/acme/uuid
  if (host.includes('lever.co')) {
    result.source = 'lever';
    if (parts[0]) result.company = titleCase(parts[0]);
    return result;
  }

  const boards: [string, Source][] = [
    ['indeed.', 'indeed'],
    ['computrabajo.', 'computrabajo'],
    ['bumeran.', 'bumeran'],
    ['zonajobs.', 'zonajobs'],
  ];
  for (const [needle, source] of boards) {
    if (host.includes(needle)) {
      result.source = source;
      return result;
    }
  }

  // Company career site: careers.pfizer.com -> Pfizer
  const labels = host.split('.').filter((l) => !COMMON_SUBDOMAINS.has(l));
  const tlds = new Set(['com', 'net', 'org', 'io', 'co', 'ar', 'mx', 'es', 'cl', 'uy', 'br', 'pe', 'jobs']);
  const name = labels.filter((l) => !tlds.has(l)).pop();
  if (name) result.company = titleCase(name);
  return result;
}

/* ------------------------------------------------------------------ */
/* Email parsing                                                      */
/* ------------------------------------------------------------------ */

export interface ParsedEmail {
  status: Status;
  statusReason: string;
  company?: string;
  role?: string;
  source: Source;
  subject?: string;
  fromName?: string;
  fromEmail?: string;
  jobUrl?: string;
  summary: string;
}

const STATUS_RULES: { status: Status; reason: string; patterns: RegExp[] }[] = [
  {
    status: 'rechazada',
    reason: 'El mail parece una respuesta negativa',
    patterns: [
      /lamentablemente/i,
      /no (vamos a|podremos|podemos) (continuar|avanzar|seguir)/i,
      /(otros|otras) candidat/i,
      /no (has|ha) sido seleccionad/i,
      /no fuiste seleccionad/i,
      /unfortunately/i,
      /not (be )?moving forward/i,
      /decided to (move|proceed|pursue) .{0,40}other/i,
      /regret to inform/i,
      /position has been filled/i,
    ],
  },
  {
    status: 'oferta',
    reason: 'Menciona una oferta o propuesta laboral',
    patterns: [/oferta (laboral|de trabajo|formal)/i, /offer letter/i, /pleased to offer/i, /job offer/i, /propuesta (económica|laboral)/i],
  },
  {
    status: 'prueba',
    reason: 'Menciona una prueba, evaluación o caso práctico',
    patterns: [/prueba t[eé]cnica/i, /caso pr[aá]ctico/i, /assessment/i, /coding challenge/i, /take[- ]home/i, /evaluaci[oó]n (online|t[eé]cnica|psicot[eé]cnica)/i],
  },
  {
    status: 'entrevista',
    reason: 'Habla de agendar una entrevista o llamada',
    patterns: [
      /entrevista/i,
      /interview/i,
      /agendar (una )?(llamada|reuni[oó]n|videollamada)/i,
      /schedule (a|an) (call|meeting|chat)/i,
      /tu disponibilidad/i,
      /your availability/i,
      /calendly\.com/i,
    ],
  },
  {
    status: 'postulada',
    reason: 'Es una confirmación de recepción de la postulación',
    patterns: [
      /recibimos tu (postulaci[oó]n|candidatura|cv)/i,
      /hemos recibido/i,
      /gracias por (postularte|tu postulaci[oó]n|tu inter[eé]s)/i,
      /thank you for (applying|your application|your interest)/i,
      /application (has been )?received/i,
      /we('ve| have) received your application/i,
    ],
  },
];

const ROLE_PATTERNS: RegExp[] = [
  /(?:puesto|posici[oó]n|vacante|b[uú]squeda|rol) (?:de |para |como )?[«"“']?([^\n"”»'.,;]{3,70})/i,
  /(?:position|role|opening) (?:of |as |for )?[«"“']?([^\n"”»'.,;]{3,70})/i,
  /for the ([^\n.,;]{3,70}?) (?:position|role)/i,
  /(?:application|postulaci[oó]n|candidatura) (?:for|a|para)(?: el puesto de)? [«"“']?([^\n"”»'.,;]{3,70})/i,
];

const COMPANY_PATTERNS: RegExp[] = [
  /(?:applying|application|interest) (?:to|at|in|with) ([A-Z][\w&.\- ]{1,40}?)(?:[.,!\n]| for| and|$)/,
  /(?:postularte|postulaci[oó]n|inter[eé]s) (?:a|en|para) ([A-Z][\w&.\- ]{1,40}?)(?:[.,!\n]| para| y|$)/,
  /(?:equipo de|team at|el equipo de|Talent Acquisition(?: Team)? (?:at|de)) ([A-Z][\w&.\- ]{1,40}?)(?:[.,!\n]|$)/,
  /(?:en|at) ([A-Z][\w&.\-]{1,30}(?: [A-Z][\w&.\-]{1,30}){0,2}) (?:nos|we|queremos|would)/,
];

const GENERIC_DOMAINS = /(gmail|hotmail|outlook|yahoo|icloud|live|proton|myworkday|workday|greenhouse|lever|linkedin|indeed|smartrecruiters|successfactors|taleo|icims|bamboohr|teamtailor|recruitee|computrabajo|bumeran|zonajobs)\./i;

function cleanCapture(s: string): string {
  return s
    .replace(/\s+(?:en|at|in|para|con|with)\s+[A-Z].*$/, '')
    .replace(/\s+(en|at|in|con|with|y|and)\s*$/i, '')
    .replace(/[\s:\-–]+$/, '')
    .trim();
}

export function parseEmail(raw: string): ParsedEmail {
  const text = raw.replace(/\r/g, '');
  const subject = /^(?:subject|asunto)\s*:\s*(.+)$/im.exec(text)?.[1]?.trim();
  const fromLine = /^(?:from|de)\s*:\s*(.+)$/im.exec(text)?.[1]?.trim();
  let fromName: string | undefined;
  let fromEmail: string | undefined;
  if (fromLine) {
    const m = /^"?([^"<]*?)"?\s*<([^>]+)>/.exec(fromLine);
    if (m) {
      fromName = m[1].trim() || undefined;
      fromEmail = m[2].trim();
    } else if (fromLine.includes('@')) {
      fromEmail = fromLine;
    } else {
      fromName = fromLine;
    }
  }
  if (!fromEmail) fromEmail = /[\w.+-]+@[\w-]+(\.[\w-]+)+/.exec(text)?.[0];

  // Status
  let status: Status = 'revision';
  let statusReason = 'No se detectaron palabras clave; se sugiere "En revisión"';
  for (const rule of STATUS_RULES) {
    if (rule.patterns.some((p) => p.test(text))) {
      status = rule.status;
      statusReason = rule.reason;
      break;
    }
  }

  // Role
  let role: string | undefined;
  const haystacks = [subject ?? '', text];
  outer: for (const h of haystacks) {
    for (const p of ROLE_PATTERNS) {
      const m = p.exec(h);
      if (m?.[1]) {
        role = cleanCapture(m[1]);
        break outer;
      }
    }
  }

  if (!role && subject) {
    // "Entrevista – Clinical Research Associate" / "Interview | CRA II"
    const m = /[-–—:|]\s*([^-–—:|]{3,70})$/.exec(subject);
    if (m?.[1] && !STATUS_RULES.some((r) => r.patterns.some((p) => p.test(m[1])))) role = cleanCapture(m[1]);
  }

  // Company
  let company: string | undefined;
  outerC: for (const h of haystacks) {
    for (const p of COMPANY_PATTERNS) {
      const m = p.exec(h);
      if (m?.[1]) {
        company = cleanCapture(m[1]);
        break outerC;
      }
    }
  }
  if (!company && fromName) {
    // "Acme Careers" / "Talent at Acme" / "Acme via Workday"
    const m = /^(.+?)\s+(?:careers|recruiting|talent(?: acquisition)?|rrhh|hr|recursos humanos|people|via .+)\b.*$/i.exec(fromName) ?? /(?:at|de)\s+(.+)$/i.exec(fromName);
    if (m?.[1]) company = cleanCapture(m[1]);
  }

  if (!company && fromEmail && !GENERIC_DOMAINS.test(fromEmail.split('@')[1] ?? '')) {
    const domain = fromEmail.split('@')[1] ?? '';
    const label = domain.split('.').filter((l) => !['mail', 'email', 'careers', 'jobs', 'notifications', 'no-reply'].includes(l))[0];
    if (label) company = titleCase(label);
  }
  // Source
  let source: Source = 'email';
  const lower = text.toLowerCase();
  if (/myworkday|workday/.test(lower)) source = 'workday';
  else if (/linkedin/.test(lower)) source = 'linkedin';
  else if (/greenhouse/.test(lower)) source = 'greenhouse';
  else if (/lever\.co/.test(lower)) source = 'lever';
  else if (/indeed/.test(lower)) source = 'indeed';
  else if (/computrabajo/.test(lower)) source = 'computrabajo';
  else if (/bumeran/.test(lower)) source = 'bumeran';
  else if (/zonajobs/.test(lower)) source = 'zonajobs';

  const jobUrl = /https?:\/\/[^\s<>"]*(myworkdayjobs|greenhouse|lever\.co|linkedin\.com\/jobs)[^\s<>"]*/i.exec(text)?.[0];

  const body = text
    .split('\n')
    .filter((l) => !/^(from|de|to|para|subject|asunto|date|fecha|cc)\s*:/i.test(l.trim()))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  const summary = body.length > 280 ? body.slice(0, 277) + '…' : body;

  return { status, statusReason, company, role, source, subject, fromName, fromEmail, jobUrl, summary };
}

/** Find existing applications that probably match a parsed email */
export function matchApplications(apps: Application[], company?: string, role?: string): Application[] {
  if (!company && !role) return [];
  const norm = (s?: string) => (s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
  const c = norm(company);
  const r = norm(role);
  return apps
    .map((a) => {
      let score = 0;
      const ac = norm(a.company);
      const ar = norm(a.role);
      if (c && ac && (ac.includes(c) || c.includes(ac))) score += 2;
      if (r && ar && (ar.includes(r) || r.includes(ar))) score += 1;
      return { a, score };
    })
    .filter((x) => x.score >= 2 || (x.score === 1 && !c))
    .sort((x, y) => y.score - x.score)
    .map((x) => x.a);
}
