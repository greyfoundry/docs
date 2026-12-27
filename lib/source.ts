import { loader } from 'fumadocs-core/source';
import { defineDocs } from 'fumadocs-mdx/macro';
import { applyMdxPreset } from 'fumadocs-mdx/config';

const docs = defineDocs({
  dir: '.generated/content',
  docs: { mdxOptions: applyMdxPreset({ rehypeCodeOptions: { langAlias: { zon: 'zig' } } }) },
});

export const source = loader(docs.toFumadocsSource(), { baseUrl: '/' });
