// The one-page version, for people with thirty seconds.
import { useEffect } from 'react';
import { fullName, useContent } from '@/os/content';
import { setPhase } from '@/os/system';
import { External, Paragraphs, Picture } from '@/ui/controls';
import { projectIcon } from '@/os/files';

export function Professional() {
  const content = useContent();
  const { about, contact } = content;
  useEffect(() => { window.scrollTo(0, 0); }, []);
  return <main className="pro">
    <nav><button onClick={() => setPhase('login')}>← Back to SAMEN-PC</button><button onClick={() => print()}>Print</button></nav>
    <header><div><h1>{fullName(content)}</h1><p className="pro-role">{about.details.role}, {about.details.location}</p><p>{about.intro.split('\n')[0]}</p><p className="pro-actions">{content.cv && <a className="pro-main" href={content.cv.src} download={content.cv.name}>Download CV</a>}<a href={`mailto:${contact.email}`}>{contact.email}</a><External href={contact.github}>GitHub</External><External href={contact.linkedin}>LinkedIn</External></p></div><Picture src={content.aboutImage} alt={fullName(content)} icon="about" size={90} /></header>
    {([['work', 'Experience'], ['education', 'Education'], ['volunteering', 'Volunteering']] as const).map(([kind, heading]) => {
      const entries = content.experience.filter((item) => item.kind === kind);
      return entries.length > 0 && <section key={kind}><h2>{heading}</h2><dl>{entries.map((item) => <div key={item.id}><dt>{item.period}</dt><dd><h3>{item.title}</h3><p>{[item.org, item.place].filter(Boolean).join(', ')}</p>{item.description?.trim() && <ul>{item.description.trim().split(/\n+/).map((line) => <li key={line}>{line}</li>)}</ul>}</dd></div>)}</dl></section>;
    })}
    <section><h2>Projects</h2>{content.projects.map((project) => <article key={project.id}><Picture src={project.image} alt="" icon={projectIcon(project)} size={64} /><div><h3>{project.title}</h3><p>{project.description}</p><p className="pro-tags">{project.tags.join(', ')}</p>{project.link && <External href={project.link}>{project.link.includes('github') ? 'Source code' : 'Website'}</External>}</div></article>)}</section>
    <section><h2>Achievements</h2><dl>{content.achievements.map((item) => <div key={item.id}><dt>{item.year}</dt><dd><h3>{item.title}</h3><p>{item.description.trim()}</p></dd></div>)}</dl></section>
    <section><h2>Skills</h2><dl>{content.skills.map((item) => <div key={item.id}><dt>{item.name}</dt><dd>{item.items.join(', ')}</dd></div>)}</dl></section>
    {content.sections.map((section) => <section key={section.id}><details><summary>{section.title}</summary><Paragraphs text={section.description} /></details></section>)}
    <footer><h2>Contact</h2><p><a href={`mailto:${contact.email}`}>{contact.email}</a><br /><a href={`tel:${contact.phone.replace(/\s/g, '')}`}>{contact.phone}</a></p></footer>
  </main>;
}
