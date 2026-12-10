import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { siteName, siteUrl, type SeoPage } from '@/lib/seo';

function jsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

export default function SeoLandingPage({ page }: { page: SeoPage }) {
  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: page.heading, item: new URL(page.path, siteUrl).toString() },
    ],
  };
  const webPage = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: page.title,
    description: page.description,
    url: new URL(page.path, siteUrl).toString(),
    isPartOf: { '@type': 'WebSite', name: siteName, url: siteUrl },
  };

  return (
    <main className="min-h-screen bg-[#080D1B] text-white">
      <Navbar />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumb) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(webPage) }} />

      <section className="container mx-auto px-6 pb-14 pt-32 md:pb-20">
        <nav aria-label="Breadcrumb" className="mb-8 text-sm text-white/50">
          <Link href="/" className="hover:text-white">Home</Link>
          <span className="mx-2" aria-hidden="true">/</span>
          <span aria-current="page">{page.heading}</span>
        </nav>
        <div className="mx-auto max-w-5xl text-center">
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.3em] text-primary">
            IGROW Learning Society · {page.eyebrow}
          </p>
          <h1 className="text-4xl font-bold leading-tight sm:text-5xl md:text-6xl">{page.heading}</h1>
          <p className="mx-auto mt-6 max-w-3xl text-base leading-7 text-white/65 md:text-lg">
            {page.introduction}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            {page.chartSymbol && (
              <Link
                href={`/trade?symbol=${encodeURIComponent(page.chartSymbol)}`}
                className="inline-flex rounded-full bg-primary px-7 py-3 font-bold text-black transition-colors hover:bg-primary/90"
              >
                {page.chartLabel ?? 'Open chart'}
              </Link>
            )}
            <Link
              href="/user/register"
              className="inline-flex rounded-full border border-white/20 px-7 py-3 font-semibold text-white transition-colors hover:bg-white/10"
            >
              Get a $2,000 demo account
            </Link>
          </div>
        </div>
      </section>

      <div className="container mx-auto grid max-w-6xl gap-6 px-6 pb-20 md:gap-8">
        {page.sections.map((section) => (
          <section key={section.heading} className="rounded-3xl border border-white/10 bg-white/[0.035] p-6 md:p-9">
            <h2 className="text-2xl font-bold tracking-tight md:text-3xl">{section.heading}</h2>
            <div className="mt-4 max-w-4xl space-y-4 text-sm leading-7 text-white/65 md:text-base">
              {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            </div>
            {section.bullets && (
              <ul className="mt-5 grid gap-3 text-sm text-white/75 sm:grid-cols-2">
                {section.bullets.map((bullet) => (
                  <li key={bullet} className="flex gap-3 rounded-xl border border-white/[0.08] bg-black/10 p-4">
                    <span aria-hidden="true" className="text-primary">•</span>
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}

        <section className="rounded-3xl border border-white/10 bg-white/[0.035] p-6 md:p-9">
          <h2 className="text-2xl font-bold tracking-tight md:text-3xl">Frequently asked questions</h2>
          <div className="mt-5 divide-y divide-white/10">
            {page.faqs.map((faq) => (
              <article key={faq.question} className="py-5 first:pt-0 last:pb-0">
                <h3 className="font-semibold text-white">{faq.question}</h3>
                <p className="mt-2 text-sm leading-6 text-white/60">{faq.answer}</p>
              </article>
            ))}
          </div>
        </section>

        <aside className="rounded-2xl border border-amber-300/15 bg-amber-300/[0.05] p-5 text-sm leading-6 text-amber-100/70">
          IGROW chart tools and demo trading are for educational and informational use. Demo orders use virtual funds only and are not routed to a broker or exchange. Market data may be delayed or otherwise limited; verify data with a licensed provider. Nothing on this website is investment advice or a recommendation to trade.
        </aside>

        <nav aria-label="Related trading resources" className="rounded-3xl border border-white/10 p-6 md:p-9">
          <h2 className="text-xl font-bold">Explore more trading resources</h2>
          <ul className="mt-4 flex flex-wrap gap-3">
            {page.related.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="inline-flex rounded-full border border-white/10 px-4 py-2 text-sm text-white/70 transition-colors hover:border-primary/40 hover:text-primary">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <Footer />
    </main>
  );
}
