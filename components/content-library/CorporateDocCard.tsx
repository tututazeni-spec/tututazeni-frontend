// components/content-library/CorporateDocCard.tsx
// Cartão de documento na vista em grelha. Desenho fiel ao mock lei.jpeg:
// capa com ondas navy/verde e pasta azul com selo verde de documento, botões
// redondos brancos (descarregar, apagar, mais) no canto, e um painel claro
// sobreposto com selo de categoria, título grande e linha de metadados
// (sensibilidade • tamanho). A informação é a do documento (categoria,
// versão, sensibilidade, tamanho, validade, tags).

'use client';

import { Lift } from '@/components/ui/Lift';
import type { ComponentProps } from 'react';

import {
  AlertCircle,
  Download,
  Eye,
  MoreHorizontal,
  Trash2,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu';
import {
  CATEGORY_CONFIG,
  SENSITIVITY_CONFIG,
} from '@/components/documents/constants';
import { formatBytes } from '@/lib/format';
import type { Document } from '@/components/documents/types';
import { formatDateNumeric } from '@/lib/format';

interface CorporateDocCardProps {
  doc: Document;
  onView: (d: Document) => void;
  onDownload: (d: Document) => void;
  /** Só passado a quem pode apagar (ADMIN): envia para a reciclagem. */
  onDelete?: (d: Document) => void;
}

// Mesmo tamanho do cartão do separador Repositório (ContentCard): ocupa a
// cela da grelha 2/3/4 colunas, com capa de h-36.
export function CorporateDocCard(
  props: ComponentProps<typeof CorporateDocCardBody>,
) {
  return (
    <Lift className="h-full [&>*]:h-full">
      <CorporateDocCardBody {...props} />
    </Lift>
  );
}

/** Ondas de fundo do cartão (navy + verde à esquerda, verde à direita). */
function CardWaves() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 300 210"
      preserveAspectRatio="none"
      className="absolute inset-0 h-full w-full"
    >
      <defs>
        <linearGradient id="dc-navy" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0B2A6B" />
          <stop offset="1" stopColor="#04163F" />
        </linearGradient>
        <linearGradient id="dc-green" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1FD59A" />
          <stop offset="1" stopColor="#0BB57A" />
        </linearGradient>
      </defs>
      <rect width="300" height="210" fill="#F4F8FF" />
      {/* esquerda: faixa clara, verde e navy */}
      <path d="M0 84 C60 62 88 30 112 0 H0 Z" fill="url(#dc-navy)" />
      <path
        d="M112 0 H128 C104 36 70 70 0 96 V84 C60 62 88 30 112 0 Z"
        fill="url(#dc-green)"
      />
      <path
        d="M0 96 C40 90 74 74 96 56 C80 84 46 104 0 112 Z"
        fill="#DCE8FB"
        opacity=".8"
      />
      {/* direita: onda azul clara, verde e navy */}
      <path
        d="M300 36 C272 66 252 108 196 130 H300 Z"
        fill="#CFE0FA"
        opacity=".7"
      />
      <path d="M300 76 C278 84 262 104 250 128 H300 Z" fill="url(#dc-green)" />
      <path d="M300 118 C282 124 262 128 240 128 H300 Z" fill="#0B3A5A" />
    </svg>
  );
}

/** Pasta azul com folhas e selo verde de documento. */
function FolderArt() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 130 104"
      className="h-28 w-auto drop-shadow-[0_10px_14px_rgba(30,90,200,0.25)]"
    >
      <defs>
        <linearGradient id="dc-folder-front" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2F8BF7" />
          <stop offset="1" stopColor="#0F4FC4" />
        </linearGradient>
        <linearGradient id="dc-folder-back" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2A7FEA" />
          <stop offset="1" stopColor="#1458CF" />
        </linearGradient>
        <linearGradient id="dc-badge" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2BDB9E" />
          <stop offset="1" stopColor="#0BB57A" />
        </linearGradient>
      </defs>
      {/* aba de trás */}
      <path
        d="M12 30 Q12 24 18 24 H40 Q44 24 46 20 Q48 14 54 14 H68 Q74 14 74 20 V24 H100 Q108 24 108 32 V80 H14 Z"
        fill="url(#dc-folder-back)"
      />
      {/* folhas */}
      <g transform="rotate(5 80 40)">
        <rect x="58" y="14" width="40" height="56" rx="5" fill="#E8EFFC" />
      </g>
      <g transform="rotate(-3 66 40)">
        <rect x="42" y="16" width="46" height="56" rx="5" fill="#F8FAFF" />
        <rect x="49" y="25" width="30" height="4" rx="2" fill="#8FB6F5" />
        <rect x="49" y="35" width="34" height="4" rx="2" fill="#8FB6F5" />
        <rect x="49" y="45" width="34" height="4" rx="2" fill="#B5CFF8" />
      </g>
      {/* frente */}
      <path
        d="M14 42 Q14 36 20 36 H84 Q96 36 100 46 L104 80 Q104 86 98 86 H20 Q14 86 14 80 Z"
        fill="url(#dc-folder-front)"
      />
      {/* selo verde */}
      <circle cx="98" cy="66" r="17" fill="url(#dc-badge)" />
      <g
        fill="none"
        stroke="#fff"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M91 57 H100 L106 63 V76 H91 Z" />
        <path d="M100 57 V63 H106" />
        <path d="M95 67 H102 M95 71 H102" />
      </g>
    </svg>
  );
}

function CorporateDocCardBody({
  doc,
  onView,
  onDownload,
  onDelete,
}: CorporateDocCardProps) {
  const catCfg = CATEGORY_CONFIG[doc.category];
  const sensCfg = SENSITIVITY_CONFIG[doc.sensitivity];
  const SensIcon = sensCfg.icon;

  const isExpiringSoon =
    doc.expiresAt &&
    new Date(doc.expiresAt) < new Date(Date.now() + 30 * 86400000) &&
    doc.status === 'ACTIVE';
  const isExpired = doc.status === 'EXPIRED';

  const open = () => onView(doc);
  // O olho da capa abre o ficheiro carregado; o painel abre o detalhe.
  const openFile = () => onDownload(doc);

  const roundBtn =
    'flex h-9 w-9 items-center justify-center rounded-full bg-white/95 shadow-elevated transition-colors hover:bg-white';

  return (
    <div className="group relative flex cursor-pointer flex-col overflow-hidden rounded-[1.75rem] border border-[#D5E1F7] bg-[#F4F8FF] shadow-card transition-shadow hover:shadow-hover">
      <CardWaves />

      {/* Capa */}
      <div
        className="relative flex h-36 items-center justify-center"
        onClick={openFile}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openFile();
          }
        }}
      >
        <FolderArt />
        {/* Overlay */}
        <div className="absolute inset-0 flex items-center justify-center bg-ink/20 opacity-0 transition-opacity group-hover:opacity-100">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-surface/90 shadow-elevated">
            <Eye size={18} strokeWidth={1.75} className="text-ink" />
          </div>
        </div>
        {/* Selos */}
        <div className="absolute left-3 top-3 flex gap-1">
          {isExpired && (
            <span className="rounded bg-danger px-1.5 py-0.5 font-body text-micro font-bold text-canvas">
              EXPIRADO
            </span>
          )}
          {doc.version !== '1.0' && (
            <span className="rounded bg-primary px-1.5 py-0.5 font-body text-micro font-bold text-canvas">
              v{doc.version}
            </span>
          )}
        </div>
        {/* Acções */}
        <div
          className="absolute right-3 top-3 flex gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => onDownload(doc)}
            aria-label="Descarregar documento"
            className={roundBtn}
          >
            <Download size={17} strokeWidth={2} className="text-[#0F1F3D]" />
          </button>
          {onDelete && (
            <button
              onClick={() => onDelete(doc)}
              aria-label="Apagar documento"
              className={roundBtn}
            >
              <Trash2 size={17} strokeWidth={2} className="text-danger" />
            </button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button aria-label="Mais ações" className={roundBtn}>
                <MoreHorizontal
                  size={17}
                  strokeWidth={2.5}
                  className="text-[#0F1F3D]"
                />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => onDownload(doc)}>
                <span className="flex items-center gap-2">
                  <Download size={13} strokeWidth={1.75} /> Download
                </span>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={open}>
                <span className="flex items-center gap-2">
                  <Eye size={13} strokeWidth={1.75} /> Ver detalhe
                </span>
              </DropdownMenuItem>
              {onDelete && (
                <DropdownMenuItem onSelect={() => onDelete(doc)}>
                  <span className="flex items-center gap-2 text-danger">
                    <Trash2 size={13} strokeWidth={1.75} /> Apagar
                  </span>
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Painel de informação */}
      <div
        className="relative mx-3 mb-3 flex-1 rounded-3xl bg-[#F5F8FE] px-4 py-3 shadow-card"
        onClick={open}
      >
        <div className="mb-2 flex items-center gap-2">
          <span
            className={`rounded-pill px-3 py-0.5 font-body text-xs font-bold text-canvas ${catCfg.dot}`}
          >
            {catCfg.label}
          </span>
        </div>

        <h4 className="mb-1.5 line-clamp-2 font-body text-base font-extrabold leading-snug text-[#0F1F3D]">
          {doc.title}
        </h4>

        <div className="flex items-center gap-2 font-body text-sm text-ink-muted">
          <SensIcon size={18} strokeWidth={1.75} className="text-[#1E3A9E]" />
          <span className="font-medium text-[#1E3A9E]">{sensCfg.label}</span>
          <span aria-hidden>•</span>
          <span>{formatBytes(doc.fileSize)}</span>
        </div>

        {(isExpiringSoon || isExpired) && (
          <div
            className={`mt-2 flex items-center gap-1.5 font-body text-micro font-medium ${isExpired ? 'text-danger' : 'text-warning-ink'}`}
          >
            <AlertCircle size={14} strokeWidth={1.75} />
            {isExpired
              ? 'Expirado'
              : `Expira ${formatDateNumeric(doc.expiresAt!)}`}
          </div>
        )}

        {doc.tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {doc.tags.slice(0, 3).map((t) => (
              <span
                key={t}
                className="rounded bg-surface-sunken px-1.5 py-0.5 font-body text-micro text-ink-muted"
              >
                {t}
              </span>
            ))}
            {doc.tags.length > 3 && (
              <span className="font-body text-micro text-ink-faint">
                +{doc.tags.length - 3}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
