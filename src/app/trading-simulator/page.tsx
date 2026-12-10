import SeoLandingPage from '@/components/seo/SeoLandingPage';
import { createSeoMetadata, getSeoPage } from '@/lib/seo';

const page = getSeoPage('trading-simulator')!;

export const metadata = createSeoMetadata(page);

export default function TradingSimulatorPage() {
  return <SeoLandingPage page={page} />;
}
