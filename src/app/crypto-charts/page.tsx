import SeoLandingPage from '@/components/seo/SeoLandingPage';
import { createSeoMetadata, getSeoPage } from '@/lib/seo';

const page = getSeoPage('crypto-charts')!;

export const metadata = createSeoMetadata(page);

export default function CryptoChartsPage() {
  return <SeoLandingPage page={page} />;
}
