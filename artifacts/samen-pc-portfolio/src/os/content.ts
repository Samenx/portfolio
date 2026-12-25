import defaults from '@/data/default-content.json';
import { defaultSkills, type SkillCategory } from '@/data/skills';
import { createStore } from './store';
import { api } from './api';

export type LinkButton = { label: string; link: string };
export type Project = { id: string; title: string; kicker: string; description: string; tags: string[]; link: string; image?: string; retroButtonEnabled?: boolean; retroButtonLabel?: string; retroButtonLink?: string };
export type Achievement = { id: string; year: string; title: string; description: string; image?: string; button?: LinkButton };
export type ExperienceKind = 'work' | 'education' | 'volunteering';
/** One line of the description is one bullet point. */
export type Experience = { id: string; kind: ExperienceKind; title: string; org: string; place?: string; period: string; description?: string };
export type Section = { id: string; app: string; title: string; description: string; image?: string; button?: LinkButton };
export type CustomApp = { id: string; title: string; description: string; image?: string; icon?: string; button?: LinkButton };
export type Contact = { email: string; phone: string; github: string; linkedin: string };
export type Content = {
  projects: Project[];
  achievements: Achievement[];
  experience: Experience[];
  gallery: { id: string; title: string; src: string }[];
  aboutImage?: string;
  cv?: { name: string; src: string; size?: string; date?: string };
  about: { title: string; intro: string; details: { location: string; role: string; status: string; uptime: string }; button?: LinkButton };
  sections: Section[];
  apps: CustomApp[];
  skills: SkillCategory[];
  contact: Contact;
};

const base = {
  ...defaults,
  skills: defaultSkills,
  contact: { email: 'ahmadsamenpc@gmail.com', phone: '+962 7 7060 1798', github: 'https://github.com/Samenx', linkedin: 'https://www.linkedin.com/in/ahmad-abu-elsamen-13102a292' },
} as unknown as Content;

const list = <T,>(value: unknown, fallback: T[]): T[] => (Array.isArray(value) ? value : fallback);

/** Accepts documents saved by any older version of the admin. */
export function normalise(value: Partial<Content>): Content {
  return {
    ...base,
    ...value,
    projects: list(value.projects, base.projects),
    achievements: list(value.achievements, base.achievements),
    experience: list(value.experience, base.experience),
    gallery: list(value.gallery, []),
    sections: list(value.sections, []),
    apps: list(value.apps, []),
    skills: list(value.skills, base.skills),
    contact: { ...base.contact, ...value.contact },
    about: { ...base.about, ...value.about, details: { ...base.about.details, ...value.about?.details } },
  };
}

export const contentStore = createStore<Content>(normalise(base));
export const useContent = () => contentStore.use((content) => content);

let loading: Promise<void> | undefined;
/** Fetches the saved content once; later callers wait for the same request. */
export const loadContent = () => (loading ??= api<{ content: Partial<Content> | null }>('/portfolio')
  .then((saved) => { if (saved.content) contentStore.set(normalise(saved.content)); }, () => { /* no server: the built-in content stays */ }));

export async function saveContent(next: Content) {
  const saved = await api<{ content: Partial<Content> }>('/portfolio', { method: 'PUT', body: { content: next } });
  contentStore.set(normalise(saved.content));
}

/** Jobs and achievements as one dated list, jobs first. */
export const milestones = (content: Content) => [
  ...content.experience.filter((item) => item.kind === 'work').map((item) => ({ id: item.id, year: item.period.match(/\d{4}/)?.[0] ?? '', title: `${item.title}, ${item.org}` })),
  ...content.achievements.map(({ id, year, title }) => ({ id, year, title })),
];

export const fullName = (content: Content) => content.about.title.replace(/\s+/g, ' ').replace(/\.\s*$/, '').trim();
