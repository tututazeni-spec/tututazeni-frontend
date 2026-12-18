// components/recruitment/public/PublicShell.tsx
// Moldura das páginas públicas de carreiras: cabeçalho com a marca do cliente (logótipo e
// cor do portal), conteúdo centrado e rodapé de privacidade. Mobile-first.

import Link from 'next/link';
import type { ReactNode } from 'react';
import type { PortalInfo } from './types';

const HEX = /^#[0-9A-Fa-f]{6}$/;

export function PublicShell({
  slug,
  portal,
  children,
}: {
  slug?: string;
  portal?: PortalInfo;
  children: ReactNode;
}) {
  // Só aceita uma cor hexadecimal válida (vem do backend, mas nunca se confia num valor de estilo).
  const color =
    portal?.primaryColor && HEX.test(portal.primaryColor)
      ? portal.primaryColor
      : '#0F1F3D';
  return (
    <div className="min-h-screen bg-canvas">
      <header style={{ backgroundColor: color }} className="text-white">
        <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-4">
          {portal?.logoUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- logótipo do cliente, origem variável
            <img
              src={portal.logoUrl}
              alt=""
              className="h-10 w-10 rounded-control bg-white object-contain p-1"
            />
          )}
          {slug ? (
            <Link
              href={`/carreiras/${slug}`}
              className="font-display text-lg font-bold"
            >
              {portal?.name ?? 'Carreiras'} · Carreiras
            </Link>
          ) : (
            <span className="font-display text-lg font-bold">Carreiras</span>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-8">{children}</main>
      <footer className="mx-auto max-w-4xl px-4 pb-10 font-body text-xs text-ink-muted">
        Os seus dados são tratados apenas para fins de recrutamento, ao abrigo
        da Lei n.º 22/11 (Proteção de Dados Pessoais). Pode pedir a sua
        eliminação a qualquer momento.
      </footer>
    </div>
  );
}
