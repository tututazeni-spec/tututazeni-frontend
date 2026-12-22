import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Integrações e API' };

export default function IntegracoesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
