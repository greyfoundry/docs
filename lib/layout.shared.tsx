import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';
import { projects } from './catalogue';

export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: <span className="brand-wordmark">Greyfoundry<span className="brand-section">Docs</span></span>,
      url: '/',
    },
    links: [{ text: 'Projects', url: '/#projects' }],
    githubUrl: 'https://github.com/greyfoundry',
    searchToggle: { enabled: projects.length > 0 },
  };
}
