import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Conformidade e Governação' };

export default function ComplianceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
