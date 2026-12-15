// lib/exportBranding.ts
// Identidade da organização (Definições › Visão geral) para os ficheiros
// exportados no browser: nome (primeira linha dos CSV) e logo (PDF). Um único
// pedido a /settings/branding, em cache durante a sessão da página; nunca
// falha — sem dados, as exportações saem como antes.

import { apiClient } from '@/lib/apiClient';

export interface ExportBranding {
  name: string;
  logoUrl: string | null;
}

let cache: Promise<ExportBranding | null> | null = null;

export function loadExportBranding(): Promise<ExportBranding | null> {
  cache ??= apiClient
    .get<{ tenantName?: string | null; logoUrl?: string | null }>(
      '/settings/branding',
    )
    .then((b) => ({
      name: b.tenantName?.trim() ?? '',
      logoUrl: b.logoUrl ?? null,
    }))
    .catch(() => {
      cache = null; // tenta de novo na próxima exportação
      return null;
    });
  return cache;
}

/** Descarta a cache (ex.: depois de gravar a identidade em Definições). */
export function resetExportBranding(): void {
  cache = null;
}
