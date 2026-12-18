'use client';

// Detalhe público de uma vaga + formulário de candidatura.

import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Briefcase } from 'lucide-react';
import { careersFetch } from '@/lib/careersApi';
import { formatDate, formatMoney } from '@/lib/format';
import {
  CONTRACT_LABEL,
  WORK_MODE_LABEL,
} from '@/components/recruitment/constants';
import { ApplyForm } from '@/components/recruitment/public/ApplyForm';
import { PublicShell } from '@/components/recruitment/public/PublicShell';
import type {
  PortalInfo,
  PublicVacancyDetail,
} from '@/components/recruitment/public/types';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-6">
      <h2 className="font-display text-lg font-bold text-ink">{title}</h2>
      <div className="mt-2 font-body text-sm text-ink">{children}</div>
    </section>
  );
}

function Bullets({ items }: { items: string[] | null }) {
  if (!items || items.length === 0) return null;
  return (
    <ul className="list-disc space-y-1 pl-5">
      {items.map((i) => (
        <li key={i}>{i}</li>
      ))}
    </ul>
  );
}

export default function PublicVacancyPage() {
  const { slug, vacancySlug } = useParams<{
    slug: string;
    vacancySlug: string;
  }>();
  const portal = useQuery({
    queryKey: ['careers', slug, 'portal'],
    queryFn: () => careersFetch<PortalInfo>(`/${encodeURIComponent(slug)}`),
    retry: false,
  });
  const vacancy = useQuery({
    queryKey: ['careers', slug, 'vacancy', vacancySlug],
    queryFn: () =>
      careersFetch<PublicVacancyDetail>(
        `/${encodeURIComponent(slug)}/vacancies/${encodeURIComponent(vacancySlug)}`,
      ),
    retry: false,
  });

  if (vacancy.isError || portal.isError) {
    return (
      <PublicShell slug={slug} portal={portal.data}>
        <EmptyState
          icon={Briefcase}
          title="Vaga indisponível"
          description="Esta vaga já não está aberta ou não existe."
        />
      </PublicShell>
    );
  }

  const v = vacancy.data;
  return (
    <PublicShell slug={slug} portal={portal.data}>
      {!v ? (
        <Skeleton
          rows={1}
          itemClassName="h-64 w-full rounded-card bg-surface-sunken"
        />
      ) : (
        <>
          <h1 className="font-display text-2xl font-bold text-ink">
            {v.title}
          </h1>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-body text-sm text-ink-muted">
            {v.location && <span>{v.location}</span>}
            {v.workMode && <span>{WORK_MODE_LABEL[v.workMode]}</span>}
            {v.contractType && <span>{CONTRACT_LABEL[v.contractType]}</span>}
            {v.closingDate && (
              <span>Candidaturas até {formatDate(v.closingDate)}</span>
            )}
            {(v.salaryMin || v.salaryMax) && (
              <span>
                {v.salaryMin
                  ? formatMoney(Number(v.salaryMin), v.currency)
                  : '…'}{' '}
                –{' '}
                {v.salaryMax
                  ? formatMoney(Number(v.salaryMax), v.currency)
                  : '…'}
              </span>
            )}
          </p>

          {v.description && (
            <Section title="Sobre a vaga">
              <p className="whitespace-pre-wrap">{v.description}</p>
            </Section>
          )}
          {v.mission && (
            <Section title="Missão">
              <p className="whitespace-pre-wrap">{v.mission}</p>
            </Section>
          )}
          {v.responsibilities && (
            <Section title="Responsabilidades">
              <p className="whitespace-pre-wrap">{v.responsibilities}</p>
            </Section>
          )}
          {(v.mandatoryRequirements?.length ?? 0) > 0 && (
            <Section title="Requisitos">
              <Bullets items={v.mandatoryRequirements} />
            </Section>
          )}
          {(v.desirableRequirements?.length ?? 0) > 0 && (
            <Section title="Valorizamos">
              <Bullets items={v.desirableRequirements} />
            </Section>
          )}
          {(v.technicalSkills?.length ?? 0) +
            (v.behavioralSkills?.length ?? 0) >
            0 && (
            <Section title="Competências">
              <Bullets
                items={[
                  ...(v.technicalSkills ?? []),
                  ...(v.behavioralSkills ?? []),
                ]}
              />
            </Section>
          )}
          {v.benefits && (
            <Section title="Benefícios">
              <p className="whitespace-pre-wrap">{v.benefits}</p>
            </Section>
          )}

          <section
            className="mt-10 rounded-card border border-border bg-surface p-5"
            aria-labelledby="apply-title"
          >
            <h2
              id="apply-title"
              className="font-display text-xl font-bold text-ink"
            >
              Candidatar-me
            </h2>
            <div className="mt-4">
              <ApplyForm
                endpoint={`/${encodeURIComponent(slug)}/vacancies/${encodeURIComponent(vacancySlug)}/apply`}
                portalSlug={slug}
                questions={v.questions}
              />
            </div>
          </section>
        </>
      )}
    </PublicShell>
  );
}
