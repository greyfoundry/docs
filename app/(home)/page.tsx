import type { Metadata } from 'next';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { ProjectDirectory } from '@/components/project-directory';
import { projects } from '@/lib/catalogue';

export const metadata: Metadata = { alternates: { canonical: '/' } };

export default function HomePage() {
  return (
    <>
      <div id="main-content" className="home-main" tabIndex={-1}>
        <section className="home-intro" aria-labelledby="home-title">
          <h1 id="home-title">Documentation,<br /><span>from the source.</span></h1>
          <div className="intro-bottom"><p>Guides, references, and architecture<br className="desktop-break" /> for the projects we build.</p><a href="#projects" className="browse-link">Browse the documentation <ArrowDown size={19} aria-hidden="true" /></a></div>
        </section>
        <ProjectDirectory projects={projects} />
      </div>
      <footer className="home-footer"><p>Built in the open. <span>Greyfoundry.</span></p><a href="https://github.com/greyfoundry">GitHub <ArrowUpRight size={14} aria-hidden="true" /></a></footer>
    </>
  );
}
