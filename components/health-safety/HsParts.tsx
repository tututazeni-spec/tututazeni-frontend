// components/health-safety/HsParts.tsx
// Peças partilhadas pelas abas de Saúde e Segurança: grelha de KPIs, linha de lista, escolha de
// colaborador, pílulas de sub-abas e campos de formulário comuns. Sem lógica de negócio.
'use client';

import type { ReactNode } from 'react';
import { DepartmentUserPicker } from '@/components/departments/DepartmentUserPicker';
import type { DirectoryUser } from '@/components/departments/departmentFormData';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Pagination } from '@/components/ui/Pagination';
import { PeriodPills } from '@/components/ui/Pills';
import type { Paginated } from './types';

export type { DirectoryUser };

/** Grelha de 4 KPIs (cartões azul-marinho do design system, via <KpiCard>). */
export function KpiGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{children}</div>
  );
}

/** Linha de lista clicável (ou só de leitura) com título, subtítulo e zona à direita. */
export function RowItem({
  title,
  subtitle,
  right,
  onClick,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  right?: ReactNode;
  onClick?: () => void;
}) {
  const body = (
    <>
      <div className="min-w-0 text-left">
        <p className="truncate font-body text-sm font-semibold text-ink">
          {title}
        </p>
        {subtitle && (
          <p className="font-body text-xs text-ink-muted">{subtitle}</p>
        )}
      </div>
      {right && (
        <div className="flex flex-wrap items-center gap-2">{right}</div>
      )}
    </>
  );
  return (
    <li>
      {onClick ? (
        <Button
          intent="ghost"
          type="button"
          onClick={onClick}
          className="h-auto w-full flex-wrap justify-between gap-2 rounded-none py-3"
        >
          {body}
        </Button>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
          {body}
        </div>
      )}
    </li>
  );
}

/** Cartão com lista de linhas separadas. */
export function ListCard({ children }: { children: ReactNode }) {
  return (
    <Card>
      <ul className="divide-y divide-border">{children}</ul>
    </Card>
  );
}

/** Escolha de colaborador (pesquisa no diretório). */
export function UserField({
  label,
  htmlFor,
  value,
  onChange,
}: {
  label: string;
  htmlFor: string;
  value: DirectoryUser | null;
  onChange: (u: DirectoryUser | null) => void;
}) {
  return (
    <DepartmentUserPicker
      label={label}
      htmlFor={htmlFor}
      value={value}
      onChange={onChange}
    />
  );
}

/** Sub-abas em pílula (secundárias): uma ativa. */
export function SubTabs<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <PeriodPills
      options={options}
      value={value}
      onChange={onChange}
      label={label}
    />
  );
}

/** Paginação de uma resposta paginada do servidor. */
export function PagerFor<T>({
  data,
  onPage,
}: {
  data: Paginated<T>;
  onPage: (p: number) => void;
}) {
  return (
    <Pagination
      page={data.meta.page}
      totalPages={data.meta.totalPages}
      onPageChange={onPage}
    />
  );
}

/** Cartão de destaque para texto de aviso de privacidade. */
export function PrivacyNote({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-card border border-border bg-surface-sunken px-3 py-2 font-body text-xs text-ink-muted">
      {children}
    </p>
  );
}

/** Rótulo + valor numa linha de detalhe. */
export function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <dt className="font-body text-xs text-ink-muted">{label}</dt>
      <dd className="font-body text-sm text-ink">{value ?? '—'}</dd>
    </div>
  );
}

/** Extrai a mensagem de um erro desconhecido. */
export function errMsg(e: unknown, fallback: string): string {
  return e instanceof Error && e.message ? e.message : fallback;
}
