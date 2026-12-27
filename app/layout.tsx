import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { RootProvider } from 'fumadocs-ui/provider/next';
import '@fontsource-variable/manrope';
import './global.css';
import { projects } from '@/lib/catalogue';

const production = process.env.VERCEL_ENV === 'production';

export const metadata: Metadata = {
  metadataBase: new URL('https://docs.greyfoundry.dev'),
  title: { default: 'Greyfoundry Docs', template: '%s · Greyfoundry Docs' },
  description: 'Guides, references, and architecture for Greyfoundry projects.',
  robots: production ? { index: true, follow: true } : { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning><body><a className="skip-link" href="#main-content">Skip to content</a><RootProvider search={{ enabled: projects.length > 0 }}>{children}</RootProvider></body></html>;
}
