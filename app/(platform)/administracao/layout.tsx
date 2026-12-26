import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Administração da Plataforma' };

export default function AdministracaoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
