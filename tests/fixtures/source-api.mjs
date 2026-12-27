const revision = 'a'.repeat(40);
const schema = 'https://raw.githubusercontent.com/greyfoundry/docs/main/manifest.schema.json';
const encode = value => ({ encoding: 'base64', size: Buffer.byteLength(value), content: Buffer.from(value).toString('base64') });

export function fixtureAPI(mode = 'projects', customize = value => value) {
  const names = mode === 'empty' ? [] : ['diszig', 'taviolo'];
  return async path => {
    if (path.startsWith('/orgs/greyfoundry/repos?')) return names.map(name => ({ name, full_name: `greyfoundry/${name}`, default_branch: 'main', private: false, archived: false, fork: false }));
    const name = names.find(value => path.startsWith(`/repos/greyfoundry/${value}/`));
    if (!name) throw new Error(`Unexpected fixture request: ${path}`);
    if (path.includes('/contents/.greyfoundry/docs.json')) {
      const manifest = customize({ $schema: schema, schemaVersion: 1, name: name === 'diszig' ? 'Diszig' : 'Taviolo', path: name, description: `Local test documentation for ${name}.`, contentDirectory: 'docs', assetsDirectory: 'docs/public', enabled: true });
      return encode(JSON.stringify(manifest));
    }
    if (path.includes('/git/ref/heads/')) return { object: { sha: revision } };
    if (path.includes('/git/trees/')) return { truncated: false, tree: [
      { path: 'docs/index.mdx', type: 'blob', mode: '100644', sha: `${name}-index`, size: 200 },
      { path: 'docs/guide.mdx', type: 'blob', mode: '100644', sha: `${name}-guide`, size: 200 },
      { path: 'docs/public/mark.svg', type: 'blob', mode: '100644', sha: `${name}-asset`, size: 80 },
    ] };
    if (path.endsWith('-index')) return encode(`---\ntitle: ${name === 'diszig' ? 'Diszig' : 'Taviolo'}\ndescription: Local browser-test fixture.\n---\n\nA local test page for keyboard, navigation, and search checks.\n\n[Read the guide](/${name}/guide)\n`);
    if (path.endsWith('-guide')) return encode('---\ntitle: Integration guide\ndescription: Local browser-test fixture.\n---\n\n## Documentation navigation\n\nSearchable fixture phrase: paper lanterns.\n\n<Tabs items={["Repository root", "Inside docs"]}>\n<Tab>Run the workspace checks.</Tab>\n<Tab>Run the documentation checks.</Tab>\n</Tabs>\n\n<Steps>\n<Step>Write a useful page.</Step>\n<Step>Review and validate the result.</Step>\n</Steps>\n');
    if (path.endsWith('-asset')) return encode('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path d="M0 0h10v10H0z"/></svg>');
    throw new Error(`Unexpected fixture request: ${path}`);
  };
}
