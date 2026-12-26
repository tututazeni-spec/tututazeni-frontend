// components/recruitment/PortalSettingsTab.tsx
// Aba «Portal e definições» (ADMIN/RH): configuração do portal público de carreiras
// (marca, texto, SEO, ativação), SLA das candidaturas, retenção de dados e cadeias de
// aprovação das requisições e propostas. Espelha PUT /recruitment/settings.

'use client';

import { useState } from 'react';
import { AlertCircle, ExternalLink } from 'lucide-react';
import {
  useRecruitmentSettings,
  useSaveRecruitmentSettings,
  type RecruitmentSettingsInput,
} from '@/hooks/useRecruitment';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Textarea } from '@/components/ui/Textarea';
import { APPROVAL_ROLE_LABEL } from './constants';
import { PortalImageField } from './PortalImageField';
import type { ApprovalRole, RecruitmentSettings } from './types';

const ROLE_ORDER: ApprovalRole[] = ['MANAGER', 'HR', 'FINANCE', 'DIRECTION'];

function ChainPicker({
  legend,
  value,
  onChange,
}: {
  legend: string;
  value: ApprovalRole[];
  onChange: (v: ApprovalRole[]) => void;
}) {
  const toggle = (r: ApprovalRole) =>
    onChange(
      ROLE_ORDER.filter((x) =>
        x === r ? !value.includes(r) : value.includes(x),
      ),
    );
  return (
    <fieldset className="rounded-card border border-border p-3">
      <legend className="px-1 font-body text-sm font-semibold text-ink">
        {legend}
      </legend>
      <div className="flex flex-wrap gap-4">
        {ROLE_ORDER.map((r) => (
          <label
            key={r}
            className="flex items-center gap-2 font-body text-sm text-ink"
          >
            <input
              type="checkbox"
              checked={value.includes(r)}
              onChange={() => toggle(r)}
            />
            {APPROVAL_ROLE_LABEL[r]}
          </label>
        ))}
      </div>
      <p className="mt-2 font-body text-xs text-ink-muted">
        Os passos seguem sempre a ordem: Gestor → RH → Finanças → Direção.
      </p>
    </fieldset>
  );
}

function SettingsForm({ s }: { s: RecruitmentSettings }) {
  const notify = useToast();
  const save = useSaveRecruitmentSettings();
  const [enabled, setEnabled] = useState(s.portalEnabled);
  const [slug, setSlug] = useState(s.portalSlug ?? '');
  const [logo, setLogo] = useState(s.portalLogoUrl ?? '');
  const [banner, setBanner] = useState(s.portalBannerUrl ?? '');
  const [color, setColor] = useState(s.portalPrimaryColor ?? '#0F1F3D');
  const [about, setAbout] = useState(s.portalAboutText ?? '');
  const [seoTitle, setSeoTitle] = useState(s.portalSeoTitle ?? '');
  const [seoDesc, setSeoDesc] = useState(s.portalSeoDescription ?? '');
  const [retention, setRetention] = useState(String(s.defaultRetentionDays));
  const [sla, setSla] = useState(String(s.applicationSlaDays));
  const [needRefs, setNeedRefs] = useState(s.requireReferenceBeforeOffer);
  const [reqChain, setReqChain] = useState<ApprovalRole[]>(s.requisitionChain);
  const [offerChain, setOfferChain] = useState<ApprovalRole[]>(s.offerChain);
  const [error, setError] = useState('');

  const submit = () => {
    setError('');
    if (enabled && !slug.trim())
      return setError('Defina o endereço (slug) para ativar o portal.');
    if (slug.trim() && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug.trim())) {
      return setError('O endereço só pode ter minúsculas, números e hífens.');
    }
    if (!/^#[0-9A-Fa-f]{6}$/.test(color))
      return setError('A cor deve ser #RRGGBB.');
    const ret = Number(retention);
    const days = Number(sla);
    if (!Number.isInteger(ret) || ret < 30 || ret > 3650) {
      return setError('A retenção deve ser entre 30 e 3650 dias.');
    }
    if (!Number.isInteger(days) || days < 1 || days > 90) {
      return setError('O SLA deve ser entre 1 e 90 dias.');
    }
    if (reqChain.length === 0 || offerChain.length === 0) {
      return setError(
        'Cada cadeia de aprovação precisa de pelo menos um passo.',
      );
    }
    // Campos de texto vazios são omitidos (o backend não aceita cadeias vazias).
    // Imagem removida envia null, para o backend a apagar.
    const image = (v: string, saved: string | null) =>
      v || (saved ? null : undefined);
    const opt = (v: string): string | undefined => v.trim() || undefined;
    const body: RecruitmentSettingsInput = {
      portalEnabled: enabled,
      portalSlug: opt(slug),
      portalLogoUrl: image(logo, s.portalLogoUrl),
      portalBannerUrl: image(banner, s.portalBannerUrl),
      portalPrimaryColor: color,
      portalAboutText: opt(about),
      portalSeoTitle: opt(seoTitle),
      portalSeoDescription: opt(seoDesc),
      requisitionChain: reqChain,
      offerChain,
      defaultRetentionDays: ret,
      applicationSlaDays: days,
      requireReferenceBeforeOffer: needRefs,
    };
    save.mutate(body, {
      onSuccess: () =>
        notify({ title: 'Definições guardadas', intent: 'success' }),
      onError: (e) =>
        setError(e.message || 'Não foi possível guardar as definições.'),
    });
  };

  const publicUrl =
    slug.trim() && typeof window !== 'undefined'
      ? `${window.location.origin}/carreiras/${slug.trim()}`
      : '';

  return (
    <form
      className="mx-auto max-w-3xl space-y-6"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-card bg-danger-subtle p-3 text-sm text-danger-ink"
        >
          <AlertCircle size={16} strokeWidth={1.75} />
          {error}
        </div>
      )}

      <section className="space-y-4 rounded-card border border-border bg-surface p-5">
        <h3 className="font-display text-lg font-bold text-ink">
          Portal de carreiras
        </h3>
        <label className="flex items-center gap-2 font-body text-sm text-ink">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
          />
          Portal público ativo
        </label>
        <FormField
          label="Endereço (slug)"
          htmlFor="ps-slug"
          hint="Ex.: minha-empresa"
        >
          <Input
            id="ps-slug"
            value={slug}
            maxLength={60}
            onChange={(e) => setSlug(e.target.value.toLowerCase())}
          />
        </FormField>
        {publicUrl && enabled && (
          <a
            href={publicUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-body text-sm font-semibold text-brand underline"
          >
            {publicUrl} <ExternalLink size={14} aria-hidden />
          </a>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <PortalImageField
            id="ps-logo"
            label="Logótipo"
            hint="Recomendado: 400 × 400 px (quadrado)"
            maxBytes={512 * 1024}
            maxLabel="512 KB"
            value={logo}
            onChange={setLogo}
            previewClassName="h-20 w-20 object-contain p-1"
          />
          <PortalImageField
            id="ps-banner"
            label="Banner"
            hint="Recomendado: 1600 × 400 px (proporção 4:1)"
            maxBytes={2 * 1024 * 1024}
            maxLabel="2 MB"
            value={banner}
            onChange={setBanner}
            previewClassName="aspect-[4/1] w-full object-cover"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Cor principal" htmlFor="ps-color">
            <div className="flex items-center gap-2">
              <input
                type="color"
                aria-label="Escolher cor"
                value={/^#[0-9A-Fa-f]{6}$/.test(color) ? color : '#0F1F3D'}
                onChange={(e) => setColor(e.target.value)}
                className="h-10 w-12 rounded-control border border-border"
              />
              <Input
                id="ps-color"
                value={color}
                maxLength={7}
                onChange={(e) => setColor(e.target.value)}
              />
            </div>
          </FormField>
          <FormField label="Título (SEO)" htmlFor="ps-seot">
            <Input
              id="ps-seot"
              value={seoTitle}
              maxLength={120}
              onChange={(e) => setSeoTitle(e.target.value)}
            />
          </FormField>
        </div>
        <FormField label="Sobre nós" htmlFor="ps-about">
          <Textarea
            id="ps-about"
            rows={4}
            className="w-full"
            maxLength={5000}
            value={about}
            onChange={(e) => setAbout(e.target.value)}
          />
        </FormField>
        <FormField label="Descrição (SEO)" htmlFor="ps-seod">
          <Textarea
            id="ps-seod"
            rows={2}
            className="w-full"
            maxLength={300}
            value={seoDesc}
            onChange={(e) => setSeoDesc(e.target.value)}
          />
        </FormField>
      </section>

      <section className="space-y-4 rounded-card border border-border bg-surface p-5">
        <h3 className="font-display text-lg font-bold text-ink">
          Processo e conformidade
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Retenção de dados (dias)"
            htmlFor="ps-ret"
            hint="Prazo do consentimento (30–3650)."
          >
            <Input
              id="ps-ret"
              type="number"
              min={30}
              max={3650}
              value={retention}
              onChange={(e) => setRetention(e.target.value)}
            />
          </FormField>
          <FormField
            label="SLA por etapa (dias)"
            htmlFor="ps-sla"
            hint="Candidaturas paradas além disto geram alerta."
          >
            <Input
              id="ps-sla"
              type="number"
              min={1}
              max={90}
              value={sla}
              onChange={(e) => setSla(e.target.value)}
            />
          </FormField>
        </div>
        <label className="flex items-center gap-2 font-body text-sm text-ink">
          <input
            type="checkbox"
            checked={needRefs}
            onChange={(e) => setNeedRefs(e.target.checked)}
          />
          Exigir verificações obrigatórias concluídas antes de enviar propostas
        </label>
        <ChainPicker
          legend="Aprovação de requisições"
          value={reqChain}
          onChange={setReqChain}
        />
        <ChainPicker
          legend="Aprovação de propostas"
          value={offerChain}
          onChange={setOfferChain}
        />
      </section>

      <div className="flex justify-end">
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? 'A guardar…' : 'Guardar definições'}
        </Button>
      </div>
    </form>
  );
}

export function PortalSettingsTab() {
  const query = useRecruitmentSettings();
  return (
    <QueryBoundary
      query={query}
      errorTitle="Não foi possível carregar as definições"
    >
      {(s) => <SettingsForm s={s} />}
    </QueryBoundary>
  );
}
