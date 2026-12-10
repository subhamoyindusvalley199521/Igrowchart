import type { Metadata } from 'next';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { courseTopics } from '@/lib/course-topics';

export const metadata: Metadata = {
  title: 'Trading Courses & Market Education | IGROW',
  description:
    'Browse IGROW Learning Society guides to stock market, forex, beginner trading, technical analysis, market research, and trader education.',
  alternates: {
    canonical: '/courses',
  },
};

export default function CoursesPage() {
  return (
    <main className="min-h-screen bg-[#080D1B] text-white">
      <Navbar />
      <section className="container mx-auto px-6 pb-16 pt-32 md:pb-24">
        <div className="mx-auto max-w-4xl text-center">
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.3em] text-primary">
            IGROW Learning Society · Kolkata, India
          </p>
          <h1 className="text-4xl font-bold leading-tight sm:text-5xl md:text-6xl">
            Trading Courses & Market Education
          </h1>
          <p className="mx-auto mt-6 max-w-3xl text-base leading-7 text-white/65 md:text-lg">
            Explore guides to trading fundamentals, stock and forex markets, chart
            analysis, research methods, and advanced learning. These pages are
            educational; confirm current course availability and syllabus with
            IGROW before enrolling.
          </p>
          <Link
            href="/#packages"
            className="mt-8 inline-flex rounded-full bg-primary px-7 py-3 font-bold text-black transition-colors hover:bg-primary/90"
          >
            View current programs
          </Link>
        </div>
      </section>

      <section className="container mx-auto px-6 pb-20 md:pb-28">
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {courseTopics.map((topic) => (
            <article
              key={topic.slug}
              className="flex flex-col rounded-3xl border border-white/10 bg-white/[0.04] p-7"
            >
              <h2 className="text-xl font-bold leading-snug">{topic.title}</h2>
              <p className="mt-4 flex-1 text-sm leading-6 text-white/60">
                {topic.introduction}
              </p>
              <Link
                href={`/courses/${topic.slug}`}
                className="mt-6 inline-flex font-semibold text-primary hover:text-white"
              >
                Read the guide <span aria-hidden="true" className="ml-2">→</span>
              </Link>
            </article>
          ))}
        </div>
      </section>
      <Footer />
    </main>
  );
}
