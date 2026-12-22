// components/administracao/TemplatesTab.tsx
// 20.9 Modelos de documento, e-mail e certificado: variáveis permitidas, pré-visualização no servidor
// (HTML sanitizado), idiomas, histórico de versões e catálogo global INNOVA (duplicar para editar).
'use client';

import { useState } from 'react';
import { Copy, Eye, FileText, History, Pencil, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { SafeHtml } from '@/components/ui/SafeHtml';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table';
import { Textarea } from '@/components/ui/Textarea';
import {
  useCreateTemplate,
  useDuplicateTemplate,
  usePreviewTemplate,
  useRestoreTemplate,
  useTemplate,
  useTemplates,
  useTemplateVariables,
  useUpdateTemplate,
} from '@/hooks/useAdministration';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { dayLabel } from '@/components/workforce-planning/format';
import { useToast } from '@/providers/ToastProvider';
import { LOCALE_LABEL, TEMPLATE_KIND_LABEL } from './constants';
import { errMsg, FormGrid, FormModal, Panel, SectionTitle } from './shared';
import type { TemplateKind, TemplateRow } from './types';

type Locale = 'pt' | 'en' | 'fr';

function Editor({ id, onClose }: { id: string | null; onClose: () => void }) {
  const toast = useToast();
  const me = useCurrentUser();
  const existing = useTemplate(id);
  const vars = useTemplateVariables();
  const create = useCreateTemplate();
  const update = useUpdateTemplate();
  const restore = useRestoreTemplate();
  const preview = usePreviewTemplate();
  const [f, setF] = useState({
    kind: 'DOCUMENT' as TemplateKind,
    code: '',
    name: '',
    locale: 'pt' as Locale,
    subject: '',
    body: '',
    global: false,
  });
  const [loaded, setLoaded] = useState(!id);
  const [html, setHtml] = useState('');
  const [error, setError] = useState('');
  if (id && existing.data && !loaded) {
    const t = existing.data;
    setF({
      kind: t.kind,
      code: t.code,
      name: t.name,
      locale: t.locale,
      subject: t.subject ?? '',
      body: t.body,
      global: t.isGlobal,
    });
    setLoaded(true);
  }
  const lockedGlobal = !!existing.data?.isGlobal && !me.data?.isSuperAdmin;
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) =>
    setF((p) => ({ ...p, [k]: v }));
  const insert = (key: string) => set('body', `${f.body}{{${key}}}`);
  const doPreview = () =>
    preview.mutate(
      { body: f.body, locale: f.locale },
      {
        onSuccess: (r) => {
          setHtml(r.html);
          setError('');
        },
        onError: (e) => setError(errMsg(e)),
      },
    );
  const submit = () => {
    if (!f.name.trim() || !f.body.trim())
      return setError('Indique o nome e o conteúdo do modelo.');
    if (f.kind === 'EMAIL' && !f.subject.trim())
      return setError('O modelo de e-mail precisa de assunto.');
    const done = {
      onSuccess: () => {
        toast({ title: 'Modelo guardado', intent: 'success' });
        onClose();
      },
      onError: (e: Error) => setError(errMsg(e)),
    };
    if (id)
      update.mutate(
        {
          id,
          body: { name: f.name, subject: f.subject || undefined, body: f.body },
        },
        done,
      );
    else
      create.mutate(
        {
          kind: f.kind,
          code: f.code,
          name: f.name,
          locale: f.locale,
          subject: f.subject || undefined,
          body: f.body,
          global: f.global || undefined,
        },
        done,
      );
  };
  return (
    <FormModal
      title={id ? `Modelo — ${f.code}` : 'Novo modelo'}
      onClose={onClose}
      onSubmit={submit}
      pending={create.isPending || update.isPending}
      error={error}
      readOnly={lockedGlobal}
      wide
      description={
        lockedGlobal
          ? 'Modelo global da INNOVA: duplique-o para o personalizar.'
          : undefined
      }
    >
      <FormGrid>
        <FormField label="Tipo" htmlFor="t-kind">
          <NativeSelect
            id="t-kind"
            className="w-full"
            value={f.kind}
            disabled={!!id}
            onChange={(e) => set('kind', e.target.value as TemplateKind)}
          >
            {Object.entries(TEMPLATE_KIND_LABEL).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Idioma" htmlFor="t-loc">
          <NativeSelect
            id="t-loc"
            className="w-full"
            value={f.locale}
            disabled={!!id}
            onChange={(e) => set('locale', e.target.value as Locale)}
          >
            {Object.entries(LOCALE_LABEL).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField
          label="Código"
          htmlFor="t-code"
          hint="Ex.: CERT_CONCLUSAO_CURSO"
        >
          <Input
            id="t-code"
            value={f.code}
            disabled={!!id}
            onChange={(e) => set('code', e.target.value.toUpperCase())}
          />
        </FormField>
        <FormField label="Nome" htmlFor="t-name">
          <Input
            id="t-name"
            value={f.name}
            disabled={lockedGlobal}
            onChange={(e) => set('name', e.target.value)}
          />
        </FormField>
      </FormGrid>
      {f.kind === 'EMAIL' && (
        <FormField label="Assunto" htmlFor="t-subj">
          <Input
            id="t-subj"
            value={f.subject}
            disabled={lockedGlobal}
            onChange={(e) => set('subject', e.target.value)}
          />
        </FormField>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <FormField label="Conteúdo (HTML com {{variáveis}})" htmlFor="t-body">
            <Textarea
              id="t-body"
              rows={12}
              value={f.body}
              disabled={lockedGlobal}
              onChange={(e) => set('body', e.target.value)}
            />
          </FormField>
          {!lockedGlobal && (
            <div
              className="flex flex-wrap gap-1.5"
              aria-label="Variáveis disponíveis"
            >
              {(vars.data?.data ?? []).map((v) => (
                <Button
                  type="button"
                  key={v.key}
                  intent="ghost"
                  size="xs"
                  title={v.label}
                  onClick={() => insert(v.key)}
                  className="font-mono"
                >{`{{${v.key}}}`}</Button>
              ))}
            </div>
          )}
          {me.data?.isSuperAdmin && !id && (
            <label className="flex items-center gap-2 font-body text-sm">
              <Checkbox
                checked={f.global}
                onChange={(e) => set('global', e.target.checked)}
              />{' '}
              Modelo global da INNOVA (visível a todas as empresas)
            </label>
          )}
        </div>
        <Panel className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-sm font-bold text-ink">
              <Eye size={14} aria-hidden /> Pré-visualização
            </h3>
            <Button
              type="button"
              intent="secondary"
              size="sm"
              loading={preview.isPending}
              onClick={doPreview}
            >
              Atualizar
            </Button>
          </div>
          {html ? (
            <SafeHtml html={html} />
          ) : (
            <p className="font-body text-xs text-ink-muted">
              Carregue em «Atualizar» para ver o resultado com dados de exemplo.
            </p>
          )}
        </Panel>
      </div>
      {existing.data && existing.data.versions.length > 1 && (
        <div className="space-y-1">
          <h3 className="flex items-center gap-2 font-display text-sm font-bold text-ink">
            <History size={14} aria-hidden /> Versões
          </h3>
          <ul className="space-y-1">
            {existing.data.versions.map((v) => (
              <li
                key={v.version}
                className="flex items-center gap-2 font-body text-xs text-ink-muted"
              >
                v{v.version} · {dayLabel(v.createdAt)}
                {v.version !== existing.data!.version && !lockedGlobal && (
                  <Button
                    type="button"
                    intent="ghost"
                    size="xs"
                    loading={restore.isPending}
                    onClick={() =>
                      restore.mutate(
                        { id: id!, version: v.version },
                        {
                          onSuccess: () => {
                            toast({
                              title: `Versão ${v.version} restaurada como nova versão`,
                              intent: 'success',
                            });
                            onClose();
                          },
                          onError: (e) => setError(errMsg(e)),
                        },
                      )
                    }
                  >
                    Restaurar
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </FormModal>
  );
}

export function TemplatesTab() {
  const toast = useToast();
  const [kind, setKind] = useState('');
  const [locale, setLocale] = useState('');
  const q = useTemplates(kind || undefined, locale || undefined);
  const dup = useDuplicateTemplate();
  const [modal, setModal] = useState<{ id: string | null } | null>(null);
  const duplicate = (t: TemplateRow) =>
    dup.mutate(t.id, {
      onSuccess: (n) => {
        toast({ title: 'Cópia criada para a sua empresa', intent: 'success' });
        setModal({ id: n.id });
      },
      onError: (e) => toast({ title: errMsg(e), intent: 'danger' }),
    });
  return (
    <div className="space-y-4">
      <SectionTitle
        title="Modelos"
        hint="Documentos, e-mails e certificados com variáveis. Só as variáveis da lista são permitidas."
        action={
          <Button onClick={() => setModal({ id: null })}>
            <Plus size={16} aria-hidden /> Novo modelo
          </Button>
        }
      />
      <div className="flex gap-3">
        <NativeSelect
          aria-label="Tipo"
          value={kind}
          onChange={(e) => setKind(e.target.value)}
        >
          <option value="">Todos os tipos</option>
          {Object.entries(TEMPLATE_KIND_LABEL).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="Idioma"
          value={locale}
          onChange={(e) => setLocale(e.target.value)}
        >
          <option value="">Todos os idiomas</option>
          {Object.entries(LOCALE_LABEL).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </NativeSelect>
      </div>
      <QueryBoundary query={q}>
        {(d) =>
          d.data.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="Sem modelos"
              description="Crie o primeiro ou peça à INNOVA para publicar modelos globais."
            />
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Nome</TableHeaderCell>
                  <TableHeaderCell>Código</TableHeaderCell>
                  <TableHeaderCell>Tipo</TableHeaderCell>
                  <TableHeaderCell>Idioma</TableHeaderCell>
                  <TableHeaderCell>Versão</TableHeaderCell>
                  <TableHeaderCell>Origem</TableHeaderCell>
                  <TableHeaderCell>Ações</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {d.data.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="font-semibold">{t.name}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {t.code}
                    </TableCell>
                    <TableCell>{TEMPLATE_KIND_LABEL[t.kind]}</TableCell>
                    <TableCell>{LOCALE_LABEL[t.locale]}</TableCell>
                    <TableCell>v{t.version}</TableCell>
                    <TableCell>
                      <Badge
                        intent={t.isGlobal ? 'info' : 'success'}
                        dot={false}
                      >
                        {t.isGlobal ? 'INNOVA' : 'Empresa'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          intent="ghost"
                          size="sm"
                          onClick={() => setModal({ id: t.id })}
                        >
                          <Pencil size={14} aria-hidden />{' '}
                          {t.isGlobal ? 'Ver' : 'Editar'}
                        </Button>
                        {t.isGlobal && (
                          <Button
                            intent="secondary"
                            size="sm"
                            loading={dup.isPending}
                            onClick={() => duplicate(t)}
                          >
                            <Copy size={14} aria-hidden /> Duplicar
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )
        }
      </QueryBoundary>
      {modal && (
        <Editor
          key={modal.id ?? 'new'}
          id={modal.id}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}
