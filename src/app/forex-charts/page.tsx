import SeoLandingPage from '@/components/seo/SeoLandingPage';
import { createSeoMetadata, getSeoPage } from '@/lib/seo';

const page = getSeoPage('forex-charts')!;

export const metadata = createSeoMetadata(page);

export default function ForexChartsPage() {
  return <SeoLandingPage page={page} />;
}
