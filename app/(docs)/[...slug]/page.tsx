import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DocsBody, DocsDescription, DocsPage, DocsTitle } from 'fumadocs-ui/layouts/docs/page';
import { createRelativeLink } from 'fumadocs-ui/mdx';
import { source } from '@/lib/source';
import { projects } from '@/lib/catalogue';
import { getMDXComponents } from '@/components/mdx';

type Props = { params: Promise<{ slug: string[] }> };

function getPage(slug: string[]) {
  if (!projects.some(project => project.path === slug[0])) notFound();
  const page = source.getPage(slug);
  if (!page) notFound();
  return page;
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const page = getPage(slug);
  const { body: MDX, toc } = await page.data.load();
  return <DocsPage toc={toc}><DocsTitle>{page.data.title}</DocsTitle><DocsDescription>{page.data.description}</DocsDescription><DocsBody id="main-content" tabIndex={-1}><MDX components={getMDXComponents({ a: createRelativeLink(source, page) })} /></DocsBody></DocsPage>;
}

export function generateStaticParams() {
  return source.generateParams();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = getPage(slug);
  return { title: page.data.title, description: page.data.description, alternates: { canonical: page.url } };
}
