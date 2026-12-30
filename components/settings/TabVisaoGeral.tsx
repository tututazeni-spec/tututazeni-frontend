// components/settings/TabVisaoGeral.tsx
// Tab "Visão Geral" (ADMIN): identidade da organização, contactos e formatos
// regionais — GET/PUT /settings/organization (docs/modulo_settings.md §1).

'use client';

import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { CURRENCY_ITEMS } from '@/lib/currencies';
import { useApiMutation, useApiQuery } from '@/hooks/useApiQuery';
import { useServerDraft } from '@/hooks/useServerDraft';
import { useToast } from '@/providers/ToastProvider';
import { useConfirm } from '@/providers/ConfirmProvider';
import { CurrencyConversionCard } from './CurrencyConversionCard';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Combobox } from '@/components/ui/Combobox';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import type { OrganizationSettings } from './types';
import { Skeleton } from '@/components/ui/Skeleton';

type Form = Omit<OrganizationSettings, 'id' | 'tenantCode'>;

const LANGUAGES = [
  { value: 'pt', label: 'Português' },
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Español' },
  { value: 'fr', label: 'Français' },
];
const DATE_FORMATS = ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'].map((v) => ({
  value: v,
  label: v,
}));
const TIME_FORMATS = [
  { value: '24h', label: '24 horas' },
  { value: '12h', label: '12 horas (AM/PM)' },
];
const NUMBER_FORMATS = [
  { value: 'pt', label: '1 234,56' },
  { value: 'en', label: '1,234.56' },
];
const EMAIL_MODES = [
  { value: 'SUGGEST', label: 'Sugerir (aceita e avisa)' },
  { value: 'ENFORCE', label: 'Obrigar (bloqueia emails fora do formato)' },
];
const EMAIL_PATTERNS = [
  { value: '{primeiroNome}.{apelido}', label: 'nome.apelido' },
];
const TIMEZONES = [
  'Africa/Luanda',
  'Africa/Maputo',
  'Europe/Lisbon',
  'America/Sao_Paulo',
  'UTC',
].map((v) => ({ value: v, label: v }));

// Sugestões para os campos "Sector" e "País"; ambos aceitam texto livre.
const SECTORS = [
  'Agricultura e Pescas',
  'Banca e Seguros',
  'Comércio e Distribuição',
  'Construção e Imobiliário',
  'Consultoria',
  'Educação e Formação',
  'Energia e Águas',
  'Hotelaria e Turismo',
  'Indústria Transformadora',
  'Mineração e Petróleo',
  'Saúde',
  'Serviços Públicos',
  'Tecnologia e Telecomunicações',
  'Transportes e Logística',
].map((v) => ({ value: v, label: v }));
const COUNTRIES = [
  'Angola',
  'Brasil',
  'Cabo Verde',
  'Guiné-Bissau',
  'Moçambique',
  'Portugal',
  'São Tomé e Príncipe',
  'Timor-Leste',
  'África do Sul',
  'Alemanha',
  'Espanha',
  'Estados Unidos',
  'França',
  'Itália',
  'Namíbia',
  'Reino Unido',
  'República Democrática do Congo',
  'Zâmbia',
  'Zimbabué',
]
  .sort((a, b) => a.localeCompare(b, 'pt'))
  .map((v) => ({ value: v, label: v }));

// Imagens (logo/favicon) guardadas como data-URL — mesmo padrão do avatar.
const MAX_IMAGE_BYTES = 1024 * 1024;

function readImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.size > MAX_IMAGE_BYTES) {
      reject(new Error('Imagem demasiado grande (máx. 1 MB).'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Falha ao ler a imagem.'));
    reader.readAsDataURL(file);
  });
}

export function TabVisaoGeral() {
  const toast = useToast();
  const confirm = useConfirm();
  const { data, isLoading, error } = useApiQuery<OrganizationSettings>(
    queryKeys.settings.organization(),
    '/settings/organization',
  );
  // updatedAt também vem no GET mas o DTO (whitelist) rejeita-o no PUT.
  const [form, setForm] = useServerDraft<Form, OrganizationSettings>(
    data,
    (d) => {
      const {
        id: _id,
        tenantCode: _code,
        updatedAt: _upd,
        ...rest
      } = d as OrganizationSettings & { updatedAt?: string | null };
      return rest;
    },
  );

  const save = useApiMutation(
    (payload: Partial<Form>) =>
      apiClient.put('/settings/organization', payload),
    {
      invalidateKeys: [
        queryKeys.settings.organization(),
        queryKeys.settings.branding(),
      ],
      onSuccess: () =>
        toast({
          title: 'Definições da organização guardadas',
          intent: 'success',
        }),
      onError: (e) => toast({ title: e.message, intent: 'danger' }),
    },
  );

  if (isLoading || !form) return <Skeleton rows={4} />;
  if (error)
    return (
      <p className="py-10 text-center text-sm text-danger">{error.message}</p>
    );

  const text = (k: keyof Form) => (form[k] as string | null) ?? '';
  const set = (k: keyof Form, v: string) =>
    setForm((f) => (f ? { ...f, [k]: v } : f));

  async function pickImage(k: 'logoUrl' | 'faviconUrl', file?: File) {
    if (!file) return;
    try {
      set(k, await readImage(file));
    } catch (e) {
      toast({ title: (e as Error).message, intent: 'danger' });
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    // "" limpa o campo no backend (EmptyStringToUndefined ignora) — só enviamos o preenchido.
    const payload = Object.fromEntries(
      Object.entries(form).filter(([, v]) => v !== null && v !== ''),
    ) as Partial<Form>;
    if (
      data &&
      form.defaultCurrency !== data.defaultCurrency &&
      !(await confirm({
        title: `Mudar a moeda para ${form.defaultCurrency}?`,
        message:
          'Só muda a sigla: os valores já registados não são convertidos.',
        confirmLabel: 'Mudar moeda',
      }))
    )
      return;
    // O domínio vazio desactiva a regra, por isso é sempre enviado.
    save.mutate({ ...payload, emailDomain: form.emailDomain ?? '' });
  }

  return (
    <>
      <form onSubmit={submit} className="grid grid-cols-2 gap-4">
        <Card className="col-span-2 overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
            Identidade
          </div>
          <CardBody>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Nome do tenant" htmlFor="tenantName">
                <Input
                  id="tenantName"
                  className="w-full"
                  value={text('tenantName')}
                  onChange={(e) => set('tenantName', e.target.value)}
                  required
                />
              </FormField>
              <FormField label="Nome da plataforma" htmlFor="platformName">
                <Input
                  id="platformName"
                  className="w-full"
                  value={text('platformName')}
                  onChange={(e) => set('platformName', e.target.value)}
                />
              </FormField>
              <FormField
                label="Logo"
                htmlFor="logoUrl"
                hint="PNG/SVG, máx. 1 MB"
              >
                <div className="flex items-center gap-3">
                  {form.logoUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={form.logoUrl}
                      alt="Logo"
                      className="h-10 w-auto"
                    />
                  )}
                  <input
                    id="logoUrl"
                    type="file"
                    accept="image/*"
                    onChange={(e) => pickImage('logoUrl', e.target.files?.[0])}
                  />
                </div>
              </FormField>
              <FormField
                label="Favicon"
                htmlFor="faviconUrl"
                hint="PNG/ICO, máx. 1 MB"
              >
                <div className="flex items-center gap-3">
                  {form.faviconUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={form.faviconUrl}
                      alt="Favicon"
                      className="h-8 w-8"
                    />
                  )}
                  <input
                    id="faviconUrl"
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      pickImage('faviconUrl', e.target.files?.[0])
                    }
                  />
                </div>
              </FormField>
            </div>
          </CardBody>
        </Card>

        <Card className="col-span-2 overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
            Dados da empresa e contactos
          </div>
          <CardBody>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="NIF" htmlFor="nif">
                <Input
                  id="nif"
                  className="w-full"
                  value={text('nif')}
                  onChange={(e) => set('nif', e.target.value)}
                />
              </FormField>
              <FormField label="Sector" htmlFor="sector">
                <Combobox
                  items={SECTORS}
                  allowCustom
                  placeholder="Selecionar ou escrever…"
                  value={text('sector')}
                  onValueChange={(v) => set('sector', v)}
                />
              </FormField>
              <FormField label="Morada" htmlFor="address">
                <Input
                  id="address"
                  className="w-full"
                  value={text('address')}
                  onChange={(e) => set('address', e.target.value)}
                />
              </FormField>
              <FormField label="País" htmlFor="country">
                <Combobox
                  items={COUNTRIES}
                  allowCustom
                  placeholder="Selecionar ou escrever…"
                  value={text('country')}
                  onValueChange={(v) => set('country', v)}
                />
              </FormField>
              <FormField label="Telefone" htmlFor="phone">
                <Input
                  id="phone"
                  className="w-full"
                  value={text('phone')}
                  onChange={(e) => set('phone', e.target.value)}
                />
              </FormField>
              <FormField label="Email de contacto" htmlFor="contactEmail">
                <Input
                  id="contactEmail"
                  type="email"
                  className="w-full"
                  value={text('contactEmail')}
                  onChange={(e) => set('contactEmail', e.target.value)}
                />
              </FormField>
              <FormField label="Website" htmlFor="website">
                <Input
                  id="website"
                  className="w-full"
                  value={text('website')}
                  onChange={(e) => set('website', e.target.value)}
                />
              </FormField>
            </div>
          </CardBody>
        </Card>

        <Card className="col-span-2 overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
            Formatos regionais
          </div>
          <CardBody>
            <div className="grid grid-cols-3 gap-4">
              <FormField label="Fuso horário" htmlFor="defaultTimezone">
                <Select
                  className="w-full"
                  items={TIMEZONES}
                  value={form.defaultTimezone}
                  onValueChange={(v) => set('defaultTimezone', v)}
                />
              </FormField>
              <FormField label="Idioma" htmlFor="defaultLanguage">
                <Select
                  className="w-full"
                  items={LANGUAGES}
                  value={form.defaultLanguage}
                  onValueChange={(v) => set('defaultLanguage', v)}
                />
              </FormField>
              <FormField label="Moeda" htmlFor="defaultCurrency">
                <Select
                  className="w-full"
                  label="Moeda"
                  placeholder="Selecionar moeda"
                  items={CURRENCY_ITEMS}
                  value={form.defaultCurrency}
                  onValueChange={(v) => set('defaultCurrency', v)}
                />
              </FormField>
              <FormField label="Formato de data" htmlFor="dateFormat">
                <Select
                  className="w-full"
                  items={DATE_FORMATS}
                  value={form.dateFormat}
                  onValueChange={(v) => set('dateFormat', v)}
                />
              </FormField>
              <FormField label="Formato de hora" htmlFor="timeFormat">
                <Select
                  className="w-full"
                  items={TIME_FORMATS}
                  value={form.timeFormat}
                  onValueChange={(v) => set('timeFormat', v)}
                />
              </FormField>
              <FormField label="Formato de números" htmlFor="numberFormat">
                <Select
                  className="w-full"
                  items={NUMBER_FORMATS}
                  value={form.numberFormat}
                  onValueChange={(v) => set('numberFormat', v)}
                />
              </FormField>
            </div>
          </CardBody>
        </Card>

        <Card className="col-span-2 overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
            Formato de email dos utilizadores
          </div>
          <CardBody>
            <div className="grid grid-cols-3 gap-4">
              <FormField
                label="Domínio de email"
                htmlFor="emailDomain"
                hint="Ex.: carrinho-sa.com. Vazio = sem restrições."
              >
                <Input
                  id="emailDomain"
                  className="w-full"
                  placeholder="empresa.com"
                  value={text('emailDomain')}
                  onChange={(e) =>
                    set('emailDomain', e.target.value.trim().toLowerCase())
                  }
                />
              </FormField>
              <FormField label="Padrão" htmlFor="emailPattern">
                <Select
                  className="w-full"
                  items={EMAIL_PATTERNS}
                  value={form.emailPattern}
                  onValueChange={(v) => set('emailPattern', v)}
                />
              </FormField>
              <FormField label="Regra" htmlFor="emailPolicyMode">
                <Select
                  className="w-full"
                  items={EMAIL_MODES}
                  value={form.emailPolicyMode}
                  onValueChange={(v) => set('emailPolicyMode', v)}
                />
              </FormField>
            </div>
          </CardBody>
        </Card>

        <div className="sticky bottom-0 z-10 col-span-2 -mx-1 flex items-center justify-end gap-3 rounded-card border border-border bg-surface/95 px-4 py-3 shadow-hover backdrop-blur">
          <span className="font-body text-xs text-ink-faint">
            Alterações (nome, logo, formatos) só ficam gravadas ao guardar.
          </span>
          <Button type="submit" disabled={save.isPending}>
            {save.isPending ? 'A guardar…' : 'Guardar alterações'}
          </Button>
        </div>
      </form>
      {data && <CurrencyConversionCard base={data.defaultCurrency} />}
    </>
  );
}
