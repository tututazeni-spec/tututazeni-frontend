'use client';

// Candidatura espontânea / inscrição no banco de talentos (pública).

import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { careersFetch } from '@/lib/careersApi';
import { ApplyForm } from '@/components/recruitment/public/ApplyForm';
import { PublicShell } from '@/components/recruitment/public/PublicShell';
import type { PortalInfo } from '@/components/recruitment/public/types';

export default function SpontaneousPage() {
  const { slug } = useParams<{ slug: string }>();
  const portal = useQuery({
    queryKey: ['careers', slug, 'portal'],
    queryFn: () => careersFetch<PortalInfo>(`/${encodeURIComponent(slug)}`),
    retry: false,
  });
  return (
    <PublicShell slug={slug} portal={portal.data}>
      <h1 className="font-display text-2xl font-bold text-ink">
        Candidatura espontânea
      </h1>
      <p className="mt-2 font-body text-sm text-ink-muted">
        Deixe-nos o seu perfil. Entrará no nosso banco de talentos e
        contactá-lo-emos quando surgir uma oportunidade adequada.
      </p>
      <div className="mt-6 rounded-card border border-border bg-surface p-5">
        <ApplyForm
          endpoint={`/${encodeURIComponent(slug)}/spontaneous`}
          portalSlug={slug}
          spontaneous
        />
      </div>
    </PublicShell>
  );
}
