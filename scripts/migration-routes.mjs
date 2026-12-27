// Preserve the currently live Diszig URLs during the Fumadocs cutover. This is
// deliberately one verified origin, not a general-purpose proxy registry.
export function migrationRoutes(projects) {
  if (projects.some(project => project.path === 'diszig')) return [];
  const origin = 'https://greyfoundry.mintlify.site';
  return [
    { source: '/diszig', destination: `${origin}/diszig` },
    { source: '/diszig/:path*', destination: `${origin}/diszig/:path*` },
    { source: '/_mintlify/:path*', destination: `${origin}/_mintlify/:path*` },
    { source: '/mintlify-assets/:path*', destination: `${origin}/mintlify-assets/:path*` },
    { source: '/api/request', destination: `${origin}/_mintlify/api/request` },
  ];
}
