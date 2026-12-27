import catalogue from '@/.generated/catalogue.json';
import { source } from './source';

export interface Project {
  name: string;
  path: string;
  description: string;
  repository: string;
  revision: string;
  contentDirectory: string;
  pageCount: number;
}

// The homepage and docs renderer use the same imported source. A manifest alone
// never creates a documentation link: its index page must actually be loaded.
export const projects = (catalogue.projects as Project[])
  .filter(project => source.getPage([project.path]) !== undefined)
  .sort((a, b) => a.name.localeCompare(b.name, 'en'));
