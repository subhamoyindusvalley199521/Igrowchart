import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import SeoLandingPage from '@/components/seo/SeoLandingPage';
import { createSeoMetadata, getSeoPage } from '@/lib/seo';

const cryptoCharts = ['bitcoin-chart', 'ethereum-chart'];
type CryptoChartProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return cryptoCharts.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: CryptoChartProps): Promise<Metadata> {
  const { slug } = await params;
  const page = getSeoPage(slug);
  return page ? createSeoMetadata(page) : {};
}

export default async function CryptoChartPage({ params }: CryptoChartProps) {
  const { slug } = await params;
  const page = getSeoPage(slug);
  if (!page) notFound();
  return <SeoLandingPage page={page} />;
}
