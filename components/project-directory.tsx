'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowDownRight, ArrowUpRight, BookOpen, Search } from 'lucide-react';
import type { Project } from '@/lib/catalogue';

export function ProjectDirectory({ projects }: { projects: Project[] }) {
  const [query, setQuery] = useState('');
  const normalized = query.trim().toLocaleLowerCase('en');
  const filtered = projects.filter(project =>
    `${project.name} ${project.description} ${project.repository}`.toLocaleLowerCase('en').includes(normalized),
  );

  return (
    <section id="projects" className="project-directory" aria-labelledby="projects-heading">
      <div className="directory-heading">
        <div>
          <h2 id="projects-heading">Find your project<span aria-hidden="true">.</span></h2>
          <p>Pick a project. Get to the details.</p>
        </div>
        {projects.length > 0 && (
          <label className="project-filter">
            <Search size={18} aria-hidden="true" />
            <span className="sr-only">Filter projects</span>
            <input type="search" placeholder="Filter projects…" value={query} onChange={event => setQuery(event.target.value)} />
          </label>
        )}
      </div>

      {projects.length === 0 ? (
        <div className="directory-empty">
          <BookOpen size={28} aria-hidden="true" />
          <h3>The next chapter is on its way.</h3>
          <p>Project documentation will appear here as it becomes available.</p>
          <a href="https://github.com/greyfoundry" className="text-link">Explore Greyfoundry on GitHub <ArrowUpRight size={16} aria-hidden="true" /></a>
        </div>
      ) : (
        <>
          <p className="directory-count" role="status" aria-live="polite">{filtered.length} {filtered.length === 1 ? 'project' : 'projects'}{normalized ? ' found' : ''}</p>
          <div className="project-grid">
            {filtered.map(project => (
              <article className="project-card" key={project.path}>
                <Link href={`/${project.path}`} className="project-documentation" aria-label={`${project.name} documentation`}>
                  <div className="project-card-title"><h3>{project.name}</h3><ArrowDownRight size={24} aria-hidden="true" /></div>
                  <p>{project.description}</p>
                  <span className="read-docs">Read documentation <ArrowUpRight size={15} aria-hidden="true" /></span>
                </Link>
                <a className="project-repository" href={project.repository} aria-label={`${project.name} source on GitHub`}>Source on GitHub <ArrowUpRight size={14} aria-hidden="true" /></a>
              </article>
            ))}
          </div>
          {filtered.length === 0 && <div className="filter-empty"><h3>No projects match “{query}”.</h3><p>Try a different name or topic.</p><button className="text-link" onClick={() => setQuery('')}>Clear filter</button></div>}
        </>
      )}
    </section>
  );
}
