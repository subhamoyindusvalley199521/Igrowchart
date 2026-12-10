import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Signals Diagnostics',
  robots: { index: false, follow: false },
};

export default function SignalsDebugLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
