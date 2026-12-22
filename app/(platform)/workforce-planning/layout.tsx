import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Planeamento da Força de Trabalho' };

export default function WorkforcePlanningLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
