import Link from 'next/link';

export default function NotFound() {
  return <main id="main-content" className="not-found"><p className="not-found-code">404</p><h1>That page isn’t here.</h1><p>Find the documentation you need in the project directory.</p><Link href="/" className="text-link">Back to Greyfoundry Docs</Link></main>;
}
