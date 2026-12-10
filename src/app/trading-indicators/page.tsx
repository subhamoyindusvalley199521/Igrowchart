import SeoLandingPage from '@/components/seo/SeoLandingPage';
import { createSeoMetadata, getSeoPage } from '@/lib/seo';

const page = getSeoPage('trading-indicators')!;

export const metadata = createSeoMetadata(page);

export default function TradingIndicatorsPage() {
  return <SeoLandingPage page={page} />;
}
