import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Footer from '@/components/layout/Footer';
import Navbar from '@/components/layout/Navbar';
import { courseTopics, getCourseTopic } from '@/lib/course-topics';

type CoursePageProps = {
  params: Promise<{ slug: string }>;
};

const siteUrl = 'https://www.igrowlearningsociety.in';

export function generateStaticParams() {
  return courseTopics.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: CoursePageProps): Promise<Metadata> {
  const { slug } = await params;
  const topic = getCourseTopic(slug);

  if (!topic) {
    return {};
  }

  const url = `${siteUrl}/courses/${topic.slug}`;

  return {
    title: topic.seoTitle,
    description: topic.description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: topic.seoTitle,
      description: topic.description,
      url,
      siteName: 'IGROW Learning Society',
      locale: 'en_IN',
      type: 'article',
    },
  };
}

export default async function CourseTopicPage({ params }: CoursePageProps) {
  const { slug } = await params;
  const topic = getCourseTopic(slug);

  if (!topic) {
    notFound();
  }

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: siteUrl,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Courses',
        item: `${siteUrl}/courses`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: topic.title,
        item: `${siteUrl}/courses/${topic.slug}`,
      },
    ],
  };

  return (
    <main className="min-h-screen bg-[#080D1B] text-white">
      <Navbar />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <section className="container mx-auto px-6 pb-16 pt-32 md:pb-20">
        <nav aria-label="Breadcrumb" className="mb-8 text-sm text-white/50">
          <Link href="/" className="hover:text-white">Home</Link>
          <span className="mx-2" aria-hidden="true">/</span>
          <Link href="/courses" className="hover:text-white">Courses</Link>
        </nav>
        <div className="max-w-4xl">
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.3em] text-primary">
            IGROW Learning Society · Kolkata, India
          </p>
          <h1 className="text-4xl font-bold leading-tight sm:text-5xl md:text-6xl">
            {topic.title}
          </h1>
          <p className="mt-6 max-w-3xl text-lg leading-8 text-white/65">
            {topic.introduction}
          </p>
          <p className="mt-4 text-sm leading-6 text-white/50">
            {topic.audience}
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              href="/#packages"
              className="inline-flex rounded-full bg-primary px-7 py-3 font-bold text-black transition-colors hover:bg-primary/90"
            >
              View current programs
            </Link>
            <Link
              href="/courses"
              className="inline-flex rounded-full border border-white/20 px-7 py-3 font-semibold text-white transition-colors hover:bg-white/10"
            >
              Browse all learning guides
            </Link>
          </div>
        </div>
      </section>

      <div className="container mx-auto grid max-w-6xl gap-6 px-6 pb-16 md:grid-cols-2 md:pb-20">
        {topic.sections.map((section) => (
          <section
            key={section.heading}
            className="rounded-3xl border border-white/10 bg-white/[0.04] p-7 md:p-8"
          >
            <h2 className="text-2xl font-bold leading-snug">{section.heading}</h2>
            <p className="mt-4 text-base leading-7 text-white/65">{section.body}</p>
            <ul className="mt-5 space-y-3 text-sm leading-6 text-white/70">
              {section.points.map((point) => (
                <li key={point} className="flex gap-3">
                  <span className="text-primary" aria-hidden="true">•</span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <section className="container mx-auto max-w-4xl px-6 pb-20 md:pb-28">
        <h2 className="text-3xl font-bold">Frequently asked questions</h2>
        <div className="mt-6 divide-y divide-white/10 border-y border-white/10">
          {topic.faqs.map((faq) => (
            <article key={faq.question} className="py-6">
              <h3 className="text-lg font-semibold">{faq.question}</h3>
              <p className="mt-2 leading-7 text-white/65">{faq.answer}</p>
            </article>
          ))}
        </div>
        <p className="mt-8 text-sm leading-6 text-white/45">
          Educational information only, not financial or investment advice.
          Trading involves risk, and losses are possible. Contact IGROW to verify
          current program details, syllabus, and enrollment terms.
        </p>
      </section>
      <Footer />
    </main>
  );
}
