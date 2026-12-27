import type { ReactNode } from 'react';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { baseOptions } from '@/lib/layout.shared';
import { source } from '@/lib/source';
import { projects } from '@/lib/catalogue';

export default function Layout({ children }: { children: ReactNode }) {
  return <DocsLayout {...baseOptions()} tree={source.getPageTree()} tabs={projects.map(project => ({ title: project.name, description: project.description, url: `/${project.path}` }))}>{children}</DocsLayout>;
}
