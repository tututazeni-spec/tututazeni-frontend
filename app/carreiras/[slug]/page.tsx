'use client';

// Portal público de carreiras (sem login): lista de vagas com pesquisa e filtros.
// O middleware deixa /carreiras aberto. Responsivo (mobile-first).

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Briefcase, MapPin } from 'lucide-react';
import { careersFetch } from '@/lib/careersApi';
import { useDebounce } from '@/hooks/useDebounce';
import { formatDate } from '@/lib/format';
import {
  CONTRACT_LABEL,
  WORK_MODE_LABEL,
} from '@/components/recruitment/constants';
import { PublicShell } from '@/components/recruitment/public/PublicShell';
import type {
  PortalInfo,
  PublicVacancyList,
} from '@/components/recruitment/public/types';
import { EmptyState } from '@/components/ui/EmptyState';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Pagination } from '@/components/ui/Pagination';
import { SearchInput } from '@/components/ui/SearchInput';
import { Skeleton } from '@/components/ui/Skeleton';
import { MoreFilters } from '@/components/ui/MoreFilters';

const PAGE_SIZE = 10;

export default function CareersPortalPage() {
  const { slug } = useParams<{ slug: string }>();
  const [search, setSearch] = useState('');
  const [location, setLocation] = useState('');
  const [workMode, setWorkMode] = useState('');
  const [contract, setContract] = useState('');
  const [page, setPage] = useState(1);
  const q = useDebounce(search);
  const loc = useDebounce(location);

  const portal = useQuery({
    queryKey: ['careers', slug, 'portal'],
    queryFn: () => careersFetch<PortalInfo>(`/${encodeURIComponent(slug)}`),
    retry: false,
  });
  const params = new URLSearchParams({
    page: String(page),
    limit: String(PAGE_SIZE),
  });
  if (q.trim()) params.set('q', q.trim());
  if (loc.trim()) params.set('location', loc.trim());
  if (workMode) params.set('workMode', workMode);
  if (contract) params.set('contractType', contract);
  const vacancies = useQuery({
    queryKey: ['careers', slug, 'vacancies', params.toString()],
    queryFn: () =>
      careersFetch<PublicVacancyList>(
        `/${encodeURIComponent(slug)}/vacancies?${params}`,
      ),
    enabled: portal.isSuccess,
    placeholderData: keepPreviousData,
  });

  if (portal.isError) {
    return (
      <PublicShell>
        <EmptyState
          icon={Briefcase}
          title="Portal indisponível"
          description="Este portal de carreiras não existe ou está desativado."
        />
      </PublicShell>
    );
  }

  return (
    <PublicShell slug={slug} portal={portal.data}>
      {portal.isLoading ? (
        <Skeleton
          rows={1}
          itemClassName="h-40 w-full rounded-card bg-surface-sunken"
        />
      ) : (
        <>
          {portal.data?.bannerUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- banner do cliente, origem variável
            <img
              src={portal.data.bannerUrl}
              alt=""
              className="mb-6 aspect-[4/1] w-full rounded-card object-cover"
            />
          )}
          <h1 className="font-display text-2xl font-bold text-ink">
            {portal.data?.seoTitle ?? `Trabalhe na ${portal.data?.name}`}
          </h1>
          {(portal.data?.aboutText || portal.data?.seoDescription) && (
            <p className="mt-2 whitespace-pre-wrap font-body text-sm text-ink-muted">
              {portal.data.aboutText ?? portal.data.seoDescription}
            </p>
          )}

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <SearchInput
              aria-label="Pesquisar vagas"
              placeholder="Pesquisar vagas"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
            <SearchInput
              aria-label="Filtrar por local"
              placeholder="Local"
              value={location}
              onChange={(e) => {
                setLocation(e.target.value);
                setPage(1);
              }}
            />
            <NativeSelect
              aria-label="Regime"
              className="w-full"
              density="sm"
              value={workMode}
              onChange={(e) => {
                setWorkMode(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Todos os regimes</option>
              {Object.entries(WORK_MODE_LABEL).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </NativeSelect>
            <MoreFilters values={[contract]}>
              <NativeSelect
                aria-label="Tipo de contrato"
                className="w-full"
                density="sm"
                value={contract}
                onChange={(e) => {
                  setContract(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Todos os contratos</option>
                {Object.entries(CONTRACT_LABEL).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </NativeSelect>
            </MoreFilters>
          </div>

          <section className="mt-6" aria-live="polite">
            {vacancies.isLoading ? (
              <Skeleton
                rows={3}
                itemClassName="h-24 w-full rounded-card bg-surface-sunken"
              />
            ) : vacancies.isError ? (
              <p role="alert" className="text-sm text-danger">
                Não foi possível carregar as vagas. Tente novamente.
              </p>
            ) : (vacancies.data?.data.length ?? 0) === 0 ? (
              <EmptyState
                icon={Briefcase}
                title="Sem vagas abertas"
                description="Não encontrámos vagas com estes critérios. Pode enviar uma candidatura espontânea."
              />
            ) : (
              <>
                <ul className="space-y-3">
                  {vacancies.data?.data.map((v) => (
                    <li key={v.id}>
                      <Link
                        href={`/carreiras/${slug}/vagas/${v.slug}`}
                        className="block rounded-card border border-border bg-surface p-4 transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        <h2 className="font-display text-lg font-bold text-ink">
                          {v.title}
                        </h2>
                        <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 font-body text-sm text-ink-muted">
                          {v.location && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin size={14} aria-hidden /> {v.location}
                            </span>
                          )}
                          {v.workMode && (
                            <span>{WORK_MODE_LABEL[v.workMode]}</span>
                          )}
                          {v.contractType && (
                            <span>{CONTRACT_LABEL[v.contractType]}</span>
                          )}
                          {v.closingDate && (
                            <span>Até {formatDate(v.closingDate)}</span>
                          )}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
                {vacancies.data && (
                  <Pagination
                    page={vacancies.data.meta.page}
                    totalPages={vacancies.data.meta.totalPages}
                    onPageChange={setPage}
                  />
                )}
              </>
            )}
          </section>

          <p className="mt-8 rounded-card border border-border bg-surface p-4 font-body text-sm text-ink">
            Não encontrou a vaga certa?{' '}
            <Link
              href={`/carreiras/${slug}/espontanea`}
              className="font-semibold underline"
            >
              Envie uma candidatura espontânea
            </Link>
            .
          </p>
        </>
      )}
    </PublicShell>
  );
}
