import fs from 'node:fs';
import path from 'node:path';

// Read from the canonical source so t-0003 can regenerate projects.json and assets,
// and rebuilding the site picks up the changes automatically.
const PROJECTS_JSON_PATH = '/home/tars/Proyectos/CV/portfolio-spec/projects.json';
const raw = fs.readFileSync(PROJECTS_JSON_PATH, 'utf-8');
const projectsData = JSON.parse(raw);

export type Lang = 'es' | 'en';

export interface Project {
  id: string;
  order: number;
  featured: boolean;
  category: string;
  theme: string;
  context: {
    type: { es: string; en: string };
    course: { es: string; en: string };
    team: { es: string; en: string };
    authorship_note: { es: string; en: string };
    date: string | null;
  };
  title: { es: string; en: string };
  tagline: { es: string; en: string };
  problem: { es: string; en: string };
  data: { es: string; en: string };
  data_source_url: string | null;
  tools: string[];
  methods: { es: string[]; en: string[] };
  results: { es: string; en: string }[];
  results_status: string;
  results_note: { es: string; en: string } | null;
  results_source: string | null;
  cover: string | null;
  cover_en?: string;
  headline: { value: { es: string; en: string }; label: { es: string; en: string } } | null;
  gallery: string[];
  gallery_alt?: { es: string; en: string }[];
  local: {
    root: string;
    folder: string;
    files?: Record<string, unknown>;
  };
  links: { repo: string | null; demo: string | null };
  open_questions: string[];
}

export const projects: Project[] = projectsData.projects as Project[];
export const categories = projectsData.categories as Record<string, { es: string; en: string }>;

export function getProjectById(id: string): Project | undefined {
  return projects.find(p => p.id === id);
}

type ThemeData = {
  id: string;
  short: { es: string; en: string };
  title: { es: string; en: string };
  description: { es: string; en: string };
  featured: string;
  projects: string[];
};

// Home page groups: one featured project opens each theme and the rest are listed below it.
// Every project must belong to exactly one theme, so none can silently drop off the home page.
export function getThemes() {
  const themes = (projectsData.themes as ThemeData[]).map(theme => {
    const items = theme.projects.map(id => {
      const project = getProjectById(id);
      if (!project) throw new Error(`Theme ${theme.id} lists an unknown project: ${id}`);
      return project;
    });
    return {
      ...theme,
      projects: items,
      featured: items.find(p => p.id === theme.featured) ?? items[0],
      rest: items.filter(p => p.id !== theme.featured)
    };
  });
  const listed = themes.flatMap(theme => theme.projects.map(p => p.id));
  if (listed.length !== projects.length || new Set(listed).size !== projects.length) {
    throw new Error('Every project must belong to exactly one theme');
  }
  return themes;
}

export function t(obj: { es: string; en: string } | undefined, lang: Lang): string {
  if (!obj) return '';
  // Keep the number and its % sign on the same line (Spanish writes them with a space).
  return (obj[lang] || obj.es || '').replace(/(\d) %/g, '$1\u00a0%');
}

export function getStatus(status: string): 'verified' | 'partial' | 'pending' | 'incomplete' {
  const s = status.toLowerCase();
  if (s.startsWith('verificado')) return 'verified';
  if (s.startsWith('parcial')) return 'partial';
  if (s.startsWith('incompleto')) return 'incomplete';
  return 'pending';
}

export function cleanTool(tool: string): string | null {
  if (tool.includes('(por confirmar)') || tool.includes('(to be confirmed)')) return null;
  return tool;
}

export function getTools(project: Project): string[] {
  return project.tools.map(cleanTool).filter((t): t is string => t !== null);
}

export function getResults(project: Project, lang: Lang): { items: string[]; note?: string } {
  const status = getStatus(project.results_status);
  if (status === 'pending') return { items: [] };
  const items = project.results.map(r => t(r, lang));

  // results_note from projects.json takes precedence (e.g. Sun50 correction).
  const sourceNote = project.results_note ? t(project.results_note, lang) : null;
  if (status === 'partial') {
    const note = sourceNote || (lang === 'es'
      ? 'Resultados completos: próximamente'
      : 'Full results: coming soon');
    return { items, note };
  }
  if (sourceNote) {
    return { items, note: sourceNote };
  }
  return { items };
}

export function getToolGroups() {
  const used = new Set(projects.flatMap(getTools));
  for (const tool of toolGroups.flatMap(g => g.tools)) {
    if (!used.has(tool)) throw new Error(`No project uses this tool: ${tool}`);
  }
  // Used at work or to do the work, so not listed in any single project.
  return [
    ...toolGroups,
    {
      name: { es: 'En el trabajo', en: 'At work' },
      tools: ['Power BI', 'Power Automate', 'PostgreSQL', 'SAP']
    },
    {
      name: { es: 'Agentes de IA', en: 'AI agents' },
      tools: ['Claude Code', 'Codex', 'OpenCode', 'GitHub Copilot']
    }
  ];
}

export function getCourse(project: Project, lang: Lang): string {
  return t(project.context.course, lang);
}

export function getTeam(project: Project, lang: Lang): string {
  return t(project.context.team, lang);
}

export const nav = {
  es: {
    projects: 'Proyectos',
    about: 'Sobre mí',
    contact: 'Contacto',
    cv: 'CV',
    home: 'Inicio'
  },
  en: {
    projects: 'Projects',
    about: 'About',
    contact: 'Contact',
    cv: 'CV',
    home: 'Home'
  }
};

export const meta = {
  es: {
    title: 'Gary Daniel Abrigo — Analista de datos',
    description: 'Portafolio de análisis de datos, machine learning y visualización. Proyectos con métricas verificadas.',
    role: 'Analista de datos · Data Science',
    heroTagline: 'Contador/Auditor y Analista de Datos, especializado en la extracción, validación y reporting estratégico de datos clave.',
    valueLine: 'Convierto datos en decisiones: tableros con historia, modelos evaluados con honestidad.',
    ctaProjects: 'Ver proyectos',
    ctaCv: 'Descargar CV',
    stack: 'Herramientas principales',
    openApp: 'Abrir la app',
    appNote: 'Puede tardar cerca de un minuto en arrancar. Si aparece en pausa, pulsa el botón para despertarla.',
    newTab: 'se abre en otra pestaña',
    prevProject: 'Anterior',
    nextProject: 'Siguiente',
    moreIn: 'Más proyectos del tema',
    keyResult: 'Resultado principal',
    projectsTitle: 'Proyectos',
    projectsIntro: (n: number, themes: number) => `${n} proyectos en ${themes} temas. Elige un tema o recórrelos todos.`,
    themesLabel: 'Temas de los proyectos',
    aboutTitle: 'Sobre mí',
    aboutText: [
      'Soy contador público y auditor, y analista de datos. Trabajo en Corporación Multi Inversiones (CMI), donde convierto datos financieros en reportes y tableros para Gerencia y automatizo tareas de los cierres contables.',
      'Allí desarrollé una base financiera centralizada con SharePoint, Power Query, Power Automate y Power Apps que alimenta tableros en Power BI, y una aplicación en Python y PostgreSQL que genera asientos contables y guarda su historial para validarlos.',
      'Hoy curso la Especialización en Data Science y la Maestría en IT Management, donde trabajo con machine learning, deep learning y Databricks.'
    ],
    agentsTitle: 'Cómo trabajo con agentes de IA',
    agentsText: 'Uso Claude Code, Codex y OpenCode para programar, analizar datos y documentar, a veces con varios agentes en paralelo. En el día a día también uso GitHub Copilot y Microsoft 365 Copilot. Reviso las cifras contra su fuente antes de publicarlas.',
    agentsLink: 'Ver el agente de marketing que hicimos en grupo',
    educationTitle: 'Formación',
    certificationsTitle: 'Certificaciones',
    contactTitle: 'Contacto',
    contactText: '¿Buscas un analista que entienda el negocio y lo respalde con datos? Escríbeme o revisa mi trabajo en GitHub.',
    cvComing: 'CV PDF: próximamente',
    linkedinPlaceholder: 'LinkedIn',
    resultsComing: 'Resultados completos: próximamente',
    viewProject: 'Ver proyecto',
    problem: 'Problema',
    data: 'Datos',
    methods: 'Métodos',
    results: 'Resultados',
    gallery: 'Galería',
    tools: 'Herramientas',
    links: 'Enlaces',
    back: 'Volver',
    universityWork: 'Trabajo universitario',
    emailCopied: 'Email copiado',
    emailLabel: 'Email'
  },
  en: {
    title: 'Gary Daniel Abrigo — Data Analyst',
    description: 'Portfolio of data analysis, machine learning and visualisation. Projects with verified metrics.',
    role: 'Data Analyst · Data Science',
    heroTagline: 'Accountant/Auditor and Data Analyst specialised in extracting, validating and strategically reporting key data.',
    valueLine: 'Turning data into decisions: dashboards with a story, models evaluated honestly.',
    ctaProjects: 'View projects',
    ctaCv: 'Download CV',
    stack: 'Main tools',
    openApp: 'Open the app',
    appNote: 'It can take about a minute to start. If it shows as asleep, press the button to wake it.',
    newTab: 'opens in a new tab',
    prevProject: 'Previous',
    nextProject: 'Next',
    moreIn: 'More projects in this theme',
    keyResult: 'Key result',
    projectsTitle: 'Projects',
    projectsIntro: (n: number, themes: number) => `${n} projects across ${themes} themes. Pick a theme or browse them all.`,
    themesLabel: 'Project themes',
    aboutTitle: 'About me',
    aboutText: [
      'I am a public accountant and auditor, and a data analyst. I work at Corporación Multi Inversiones (CMI), where I turn financial data into reports and dashboards for management and automate accounting-close tasks.',
      'There I built a centralised financial database with SharePoint, Power Query, Power Automate and Power Apps that feeds Power BI dashboards, and a Python and PostgreSQL application that generates journal entries and keeps their history for validation.',
      'I am currently studying a Specialisation in Data Science and a Master in IT Management, working with machine learning, deep learning and Databricks.'
    ],
    agentsTitle: 'How I work with AI agents',
    agentsText: 'I use Claude Code, Codex and OpenCode to write code, analyse data and document work, sometimes with several agents in parallel. Day to day I also use GitHub Copilot and Microsoft 365 Copilot. I check figures against their source before publishing them.',
    agentsLink: 'See the marketing agent we built as a team',
    educationTitle: 'Education',
    certificationsTitle: 'Certifications',
    contactTitle: 'Contact',
    contactText: 'Looking for an analyst who understands the business and backs it up with data? Email me or check my work on GitHub.',
    cvComing: 'CV PDF: coming soon',
    linkedinPlaceholder: 'LinkedIn',
    resultsComing: 'Full results: coming soon',
    viewProject: 'View project',
    problem: 'Problem',
    data: 'Data',
    methods: 'Methods',
    results: 'Results',
    gallery: 'Gallery',
    tools: 'Tools',
    links: 'Links',
    back: 'Back',
    universityWork: 'University work',
    emailCopied: 'Email copied',
    emailLabel: 'Email'
  }
};

export const education = {
  es: [
    { school: 'Universidad Rafael Landívar', degree: 'Especialización en Data Science y Maestría en IT Management', period: '2026 – 2027 (en curso)' },
    { school: 'Universidad de San Carlos de Guatemala (USAC)', degree: 'Maestría en Administración Financiera', period: '2023 – 2024 (no finalizada)' },
    { school: 'Universidad San Carlos de Guatemala', degree: 'Contaduría Pública y Auditoría', period: '2018 – 2023' }
  ],
  en: [
    { school: 'Universidad Rafael Landívar', degree: 'Specialisation in Data Science and Master in IT Management', period: '2026 – 2027 (in progress)' },
    { school: 'Universidad de San Carlos de Guatemala (USAC)', degree: 'Master in Financial Administration', period: '2023 – 2024 (not completed)' },
    { school: 'Universidad San Carlos de Guatemala', degree: 'Public Accounting and Auditing', period: '2018 – 2023' }
  ]
};

export const certifications = [
  { name: 'Real-World AI with Claude', issuer: 'Advancing Women in Tech', date: '2026' },
  { name: 'Comunicación efectiva para el líder actual', issuer: 'Tecnológico de Monterrey', date: '2026' },
  { name: 'Harnessing the Power of Data with Power BI', issuer: 'Microsoft', date: '2026' },
  { name: 'Preparing Data for Analysis with Microsoft Excel', issuer: 'Microsoft', date: '2026' },
  { name: 'Databricks Fundamentals Accreditation', issuer: 'Databricks', date: '2026' },
  { name: 'Microsoft Certified: Power Platform Fundamentals (PL-900)', issuer: 'Microsoft', date: '2025' },
  { name: 'Programa ONE Tech Foundation G8 - Data Science', issuer: 'Alura Latam', date: '2025' },
  { name: 'Lean Six Sigma Yellow Belt Certified', issuer: 'Corporación Multi Inversiones', date: '2025' }
];

export const owner = projectsData.owner as {
  github: string;
  site: string;
  email: string;
  email_public: boolean;
};

export const personal = {
  name: 'Gary Daniel Abrigo Raymundo',
  email: owner.email_public ? owner.email : 'abrigogary@gmail.com',
  github: 'https://github.com/d4nnABR',
  linkedin: 'https://www.linkedin.com/in/garyabr/',
  location: 'Guatemala'
};

export const siteUrl = 'https://garyabrigo.github.io';

// Flag to reactivate the CV page/links once the PDFs are approved.
// Publishing without a CV yet means CV_ENABLED must stay unset/false;
// set CV_ENABLED=true (env var) to bring the nav link, footer link,
// hero button and /cv/ + /es/cv/ pages back into the build.
export const cvEnabled = process.env.CV_ENABLED === 'true';

// English is the default language and lives at the site root; Spanish lives under /es/.
export function homeHref(lang: Lang, hash = ''): string {
  return (lang === 'es' ? '/es/' : '/') + hash;
}

export function projectHref(lang: Lang, id: string): string {
  return lang === 'es' ? `/es/proyectos/${id}/` : `/projects/${id}/`;
}

export function cvHref(lang: Lang): string {
  return lang === 'es' ? '/es/cv/' : '/cv/';
}

export function getLanguagePath(path: string, targetLang: Lang): string {
  const isEs = path === '/es' || path.startsWith('/es/');
  let base = isEs ? path.slice(3) || '/' : path;
  base = base.replace(/^\/proyectos\//, '/projects/');
  if (targetLang === 'en') return base;
  return '/es' + base.replace(/^\/projects\//, '/proyectos/');
}

// Ensure asset paths are absolute so they work from pages at any depth.
export function assetPath(src: string | null | undefined): string | null {
  if (!src) return null;
  if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('/')) return src;
  return '/' + src.replace(/^\//, '');
}

// Covers with text exist in both languages; the rest share one image.
export function coverPath(project: Project, lang: Lang): string | null {
  return (lang === 'en' && project.cover_en) || project.cover;
}

export function coverAlt(project: Project, lang: Lang): string {
  if (project.cover_en && project.headline) {
    return `${t(project.title, lang)}: ${t(project.headline.value, lang)} ${t(project.headline.label, lang)}`;
  }
  const i = project.cover ? project.gallery.indexOf(project.cover) : -1;
  return i >= 0 && project.gallery_alt?.[i] ? t(project.gallery_alt[i], lang) : `${t(project.title, lang)}: ${t(project.tagline, lang)}`;
}

export const thumbPath = (src: string | null) => assetPath(src)?.replace('.webp', '-thumb.webp') ?? null;

// Streamlit's free tier puts idle apps to sleep, so those links carry a start-up notice.
export const isSleepyApp = (url: string) => new URL(url).hostname.endsWith('.streamlit.app');

// The tools that carry the work, grouped. Every name must appear in at least one project.
export const toolGroups = [
  { name: { es: 'Análisis', en: 'Analysis' }, tools: ['Python', 'pandas', 'SQL', 'R'] },
  { name: { es: 'Modelos', en: 'Models' }, tools: ['scikit-learn', 'TensorFlow / Keras', 'PyTorch', 'MLflow'] },
  { name: { es: 'Datos en plataforma', en: 'Data platforms' }, tools: ['Databricks', 'PySpark', 'Confluent Cloud (Kafka)', 'Unity Catalog'] },
  { name: { es: 'Presentación', en: 'Presentation' }, tools: ['Looker Studio', 'Streamlit', 'matplotlib', 'Vercel'] }
];

// Real cover dimensions, so lazy images reserve their space and theme links land where they should.
export function coverSize(src: string | null): { width: number; height: number } {
  const fallback = { width: 1600, height: 1000 };
  if (!src) return fallback;
  const file = path.join(path.dirname(PROJECTS_JSON_PATH), src);
  if (!fs.existsSync(file)) return fallback;
  const b = fs.readFileSync(file).subarray(0, 30);
  switch (b.toString('latin1', 12, 16)) {
    case 'VP8 ':
      return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
    case 'VP8L': {
      const bits = b.readUInt32LE(21);
      return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
    }
    case 'VP8X':
      return { width: b.readUIntLE(24, 3) + 1, height: b.readUIntLE(27, 3) + 1 };
    default:
      return fallback;
  }
}

// Pre-build helper: copy assets from the canonical source so rebuilds stay fresh.
export function syncAssets(): void {
  const source = '/home/tars/Proyectos/CV/portfolio-spec/assets';
  const dest = path.resolve('public/assets');
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }
  for (const file of fs.readdirSync(source)) {
    if (!file.endsWith('.webp')) continue;
    fs.copyFileSync(path.join(source, file), path.join(dest, file));
  }
}
