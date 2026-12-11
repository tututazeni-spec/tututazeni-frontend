// components/content-library/CorporateDocsHero.tsx
// Cabeçalho do separador Documentos Corporativos — desenho de
// public/images/documento.jpeg.

'use client';

import { ChevronDown, Plus } from 'lucide-react';
import { CorporateDocsArt } from './CorporateDocsArt';
import { CATEGORY_CONFIG } from '@/components/documents/constants';
import { CORPORATE_DOC_CATEGORIES } from '@/components/documents/types';
import { Button } from '@/components/ui/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu';

export type QuickFilter =
  | 'all'
  | 'unread'
  | 'mandatory'
  | 'recent'
  | 'favorites'
  | 'active'
  | 'expired'
  | 'archived';

export const QUICK_FILTERS: { id: QuickFilter; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'unread', label: 'Não lidos' },
  { id: 'mandatory', label: 'Obrigatórios' },
  { id: 'recent', label: 'Recentes' },
  { id: 'favorites', label: 'Favoritos' },
  { id: 'active', label: 'Em vigor' },
  { id: 'expired', label: 'Expirados' },
  { id: 'archived', label: 'Arquivo' },
];

/** Quantos filtros ficam à vista; os restantes vão para "+ Mais". */
const MAIN_FILTERS = 5;

const pillClass = (active: boolean) =>
  `rounded-full border px-[1.3cqw] py-[0.55cqw] font-body text-[max(12px,1.12cqw)] font-medium transition-colors ${
    active
      ? 'border-[#0F1F3D] bg-[#0F1F3D] text-white'
      : 'border-brand-line bg-[#EAF0FA] text-[#0F1F3D] hover:bg-[#DCE7F9]'
  }`;

interface CorporateDocsHeroProps {
  canAuthor: boolean;
  quickFilter: QuickFilter;
  onQuickFilter: (f: QuickFilter) => void;
  pendingCount: number;
  /** Chips de categoria (só nas listas por categoria). */
  showCategories: boolean;
  category: string;
  onCategory: (c: string) => void;
  onNew: () => void;
}

export function CorporateDocsHero({
  canAuthor,
  quickFilter,
  onQuickFilter,
  pendingCount,
  showCategories,
  category,
  onCategory,
  onNew,
}: CorporateDocsHeroProps) {
  return (
    <div className="[container-type:inline-size]">
      <section className="relative flex overflow-hidden rounded-[22px] border border-brand-line bg-gradient-to-br from-white to-[#EEF3FB] shadow-[0_8px_24px_rgba(15,31,61,0.08)] lg:min-h-[20.31cqw]">
        <div className="hidden w-[27.7cqw] shrink-0 lg:block">
          <CorporateDocsArt />
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-center gap-[max(6px,0.8cqw)] p-4 lg:py-[1.8cqw] lg:pl-[2.2cqw] lg:pr-[1.1cqw]">
          <div>
            <h2 className="font-display text-[max(18px,2.09cqw)] font-extrabold leading-tight text-[#0F1F3D]">
              Documentos Corporativos
            </h2>
            <p className="mt-[0.4cqw] max-w-[43cqw] font-body text-[max(12px,1.28cqw)] leading-[1.3] text-[#1F3358]">
              Normas, políticas, circulares, ordens de serviço, leis &
              regulamentos, procedimentos, formulários e modelos.
            </p>
          </div>
          {canAuthor && (
            <div className="absolute right-[2cqw] top-[1.4cqw]">
              <Button size="sm" onClick={() => onNew()}>
                <Plus size={14} strokeWidth={1.75} /> Novo Documento
              </Button>
            </div>
          )}

          {/* Filtros rápidos */}
          <div className="flex flex-wrap items-center gap-[0.65cqw]">
            {QUICK_FILTERS.slice(0, MAIN_FILTERS).map((f) => (
              <button
                key={f.id}
                onClick={() => onQuickFilter(f.id)}
                className={pillClass(quickFilter === f.id)}
              >
                {f.label}
                {f.id === 'unread' && pendingCount > 0 && (
                  <span className="ml-1.5 rounded-pill bg-danger px-1.5 text-micro text-white">
                    {pendingCount}
                  </span>
                )}
              </button>
            ))}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className={`inline-flex items-center gap-1.5 ${pillClass(
                    QUICK_FILTERS.slice(MAIN_FILTERS).some(
                      (f) => f.id === quickFilter,
                    ),
                  )}`}
                >
                  {QUICK_FILTERS.slice(MAIN_FILTERS).find(
                    (f) => f.id === quickFilter,
                  )?.label ?? (
                    <>
                      <Plus size={13} strokeWidth={2} /> Mais
                    </>
                  )}
                  <ChevronDown size={13} strokeWidth={2} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {QUICK_FILTERS.slice(MAIN_FILTERS).map((f) => (
                  <DropdownMenuItem
                    key={f.id}
                    onSelect={() => onQuickFilter(f.id)}
                  >
                    {f.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Categorias */}
          {showCategories && (
            <div className="space-y-[0.6cqw] border-t border-brand-line pt-[0.9cqw]">
              <p className="font-body text-[max(11px,0.9cqw)] font-bold uppercase tracking-wider text-brand-muted">
                Categorias
              </p>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(max(170px,17cqw),1fr))] gap-x-[0.6cqw] gap-y-[0.55cqw]">
                {[
                  { id: '', label: 'Todas as categorias' },
                  ...CORPORATE_DOC_CATEGORIES.map((c) => ({
                    id: c as string,
                    label: CATEGORY_CONFIG[c].label,
                  })),
                ].map((c) => (
                  <button
                    key={c.id || 'all'}
                    onClick={() => onCategory(c.id === category ? '' : c.id)}
                    className={`w-full rounded-full border px-[1cqw] py-[0.35cqw] text-center font-body text-[max(11px,0.96cqw)] transition-colors ${
                      category === c.id
                        ? 'border-[#0F1F3D] bg-[#0F1F3D] font-semibold text-white'
                        : 'border-brand-line bg-white font-medium text-[#0F1F3D] hover:bg-[#EAF0FA]'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
