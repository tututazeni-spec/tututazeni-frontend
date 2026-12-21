import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Saúde e Segurança' };

export default function HealthSafetyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
