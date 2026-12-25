import { lazy, Suspense } from 'react';
import { useContent } from '@/os/content';
import { openFolder, openProject, projectIcon } from '@/os/files';
import { closeWindow, external, open } from '@/os/system';
import { MenuBar, Paragraphs, Picture, Tabs, TaskGroup, TaskLink, TaskPane } from '@/ui/controls';
import { Icon } from '@/ui/icons';
import type { AppProps } from '.';

const demo = (name: string) => lazy(async () => ({ default: (await import('./demos'))[name as 'Seer'] }));

type Extra = { role: string; facts: string[]; demoTitle: string; demo: ReturnType<typeof demo> };
const EXTRAS: Record<string, Extra> = {
  seer: { role: 'Team leader and application developer', demoTitle: 'Sea Map', demo: demo('Seer'), facts: ['Led the team, assigned the development tasks and coordinated the software side', 'Built the application with React, Node.js and SQL', 'Connected it to ESP32 hardware, the central controller for the sensors and GPS', '3rd place at the HTU Blue Horizons Hackathon, and qualified for the exhibition in Aqaba'] },
  gharsa: { role: 'E-commerce developer', demoTitle: 'Plant Finder', demo: demo('Gharsa'), facts: ['Online plant store for the Jordanian market, priced in Jordanian dinars', 'Every plant lists the temperature and humidity it needs', 'Products, categories, payment methods, custom code and a chatbot', '2nd place, E-Commerce Website Competition 2026'] },
  os: { role: 'Kernel developer', demoTitle: 'Diagnostics', demo: demo('Kernel'), facts: ['Written in C and Assembly, directly against the hardware', 'Developed and tracked with Git and GitHub', 'Still being improved'] },
  lfs: { role: 'System builder', demoTitle: 'Build Console', demo: demo('Lfs'), facts: ['Downloaded, extracted, configured, compiled and installed every component by hand', 'Worked in Linux, Bash and source code throughout', 'Configured the finished system manually'] },
  mentora: { role: 'Full-stack developer', demoTitle: 'Database', demo: demo('Mentora'), facts: ['Full-stack web application backed by SQL', 'Create, read, update and delete for each of the main entities', 'Course, user and purchasing workflows in one system'] },
};

export function ProjectApp({ id, args }: AppProps) {
  const { projects, contact } = useContent();
  const project = projects.find((item) => item.id === args.key);
  if (!project) return <p className="files-empty">This project has been moved or deleted.</p>;
  const extra = EXTRAS[project.id];
  const Demo = extra?.demo;
  const github = project.link.includes('github.com');
  const linkLabel = github ? 'View source on GitHub' : 'Visit website';
  const second = project.retroButtonEnabled && project.retroButtonLink && project.retroButtonLink !== project.link;
  return <div className="column">
    <MenuBar menus={{
      File: [{ label: linkLabel, icon: github ? 'github' : 'web', disabled: !project.link, run: () => external(project.link) }, '-', { label: 'Exit', run: () => closeWindow(id) }],
      Go: projects.map((item) => ({ label: item.title, icon: projectIcon(item), checked: item === project, run: () => { closeWindow(id); openProject(item); } })),
      Help: [{ label: 'Ask Ahmad about this', icon: 'mail', run: () => open('contact', { subject: `About ${project.title}` }) }],
    }} />
    <div className="split">
      <TaskPane>
        <TaskGroup primary title="Project Tasks">
          {project.link && <TaskLink icon={github ? 'github' : 'web'} onClick={() => external(project.link)}>{linkLabel}</TaskLink>}
          {second && <TaskLink icon="web" onClick={() => external(project.retroButtonLink!)}>{project.retroButtonLabel || 'Visit'}</TaskLink>}
          <TaskLink icon="mail" onClick={() => open('contact', { subject: `About ${project.title}` })}>Ask about this project</TaskLink>
        </TaskGroup>
        <TaskGroup title="Other Places"><TaskLink icon="projects" onClick={() => openFolder('projects')}>My Projects</TaskLink><TaskLink icon="github" onClick={() => external(contact.github)}>GitHub profile</TaskLink></TaskGroup>
        <TaskGroup title="Details"><p><b>{project.title}</b></p>{extra && <p>{extra.role}</p>}<p>Built with: {project.tags.join(', ')}</p></TaskGroup>
      </TaskPane>
      <Tabs className="fill" tabs={[
        { id: 'overview', label: 'Overview', body: <article className="doc">
          <header className="doc-head"><Icon name={projectIcon(project)} size={52} /><div><h1>{project.title}</h1><p>{extra?.role ?? project.kicker}</p></div></header>
          {project.image && <Picture src={project.image} alt={`${project.title} preview`} icon={projectIcon(project)} size={72} className="doc-image" />}
          <Paragraphs text={project.description} />
          {extra && <><h2>What was done</h2><ul>{extra.facts.map((fact) => <li key={fact}>{fact}</li>)}</ul></>}
          <h2>Built with</h2><ul className="chips">{project.tags.map((tag) => <li key={tag}>{tag}</li>)}</ul>
        </article> },
        ...(Demo ? [{ id: 'demo', label: extra.demoTitle, body: <Suspense fallback={<p className="loading">Starting…</p>}><Demo /></Suspense> }] : []),
      ]} />
    </div>
  </div>;
}
