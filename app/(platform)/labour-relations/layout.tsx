import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Relações Laborais' };

export default function LabourRelationsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
