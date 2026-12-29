import type { Metadata } from 'next';
import { NoHover } from '@/components/executive-reports/NoHover';

export const metadata: Metadata = { title: 'Relatório Executivos' };

export default function ExecutiveReportsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <NoHover>{children}</NoHover>;
}
