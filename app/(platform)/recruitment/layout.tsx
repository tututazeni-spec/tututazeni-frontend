import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Recrutamento' };

export default function RecruitmentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
