import SeoLandingPage from '@/components/seo/SeoLandingPage';
import { createSeoMetadata, getSeoPage } from '@/lib/seo';

const page = getSeoPage('demo-trading')!;

export const metadata = createSeoMetadata(page);

export default function DemoTradingPage() {
  return <SeoLandingPage page={page} />;
}
