// components/recruitment/public/ApplyForm.tsx
// Formulário público de candidatura (a uma vaga ou espontânea): dados pessoais, CV (PDF/DOCX),
// carta, portefólio, perguntas da vaga e CONSENTIMENTO EXPLÍCITO (Lei n.º 22/11).
// O campo «website» é um isco anti-robô (escondido de pessoas e leitores de ecrã).

'use client';

import Link from 'next/link';
import { useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import {
  CareersApiError,
  careersFetch,
  readFileAsDataUrl,
} from '@/lib/careersApi';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import type { ApplyResult, PublicVacancyDetail } from './types';

const MAX_CV_BYTES = 3 * 1024 * 1024;
const CV_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

const str = (v: string): string | undefined => v.trim() || undefined;

export interface ApplyFormProps {
  /** Caminho POST relativo a /public/careers (ex.: `/slug/vacancies/vaga/apply`). */
  endpoint: string;
  portalSlug: string;
  questions?: PublicVacancyDetail['questions'];
  /** Candidatura espontânea: mostra o campo «área de interesse». */
  spontaneous?: boolean;
}

export function ApplyForm({
  endpoint,
  portalSlug,
  questions = [],
  spontaneous,
}: ApplyFormProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [nationality, setNationality] = useState('');
  const [residence, setResidence] = useState('');
  const [area, setArea] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [portfolio, setPortfolio] = useState('');
  const [cv, setCv] = useState<File | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<ApplyResult | null>(null);

  const submit = async () => {
    setError('');
    if (!fullName.trim()) return setError('Indique o seu nome.');
    if (!/^\S+@\S+\.\S+$/.test(email.trim()))
      return setError('Indique um e-mail válido.');
    if (!cv) return setError('Anexe o seu CV (PDF ou Word).');
    if (!CV_TYPES.includes(cv.type))
      return setError('O CV deve ser um ficheiro PDF ou DOCX.');
    if (cv.size > MAX_CV_BYTES) return setError('O CV não pode exceder 3 MB.');
    if (portfolio.trim() && !/^https?:\/\//i.test(portfolio.trim())) {
      return setError(
        'A ligação do portefólio deve começar por http:// ou https://.',
      );
    }
    if (!consent)
      return setError('É necessário dar o consentimento para continuar.');
    const missing = questions.find((q) => !answers[q.question]?.trim());
    if (missing) return setError(`Responda à pergunta: ${missing.question}`);

    setBusy(true);
    try {
      const body = {
        fullName: fullName.trim(),
        email: email.trim(),
        phone: str(phone),
        nationality: str(nationality),
        residence: str(residence),
        coverLetter: str(coverLetter),
        portfolioUrl: str(portfolio),
        cv: await readFileAsDataUrl(cv),
        cvFileName: cv.name.slice(0, 200),
        consent: true,
        website,
        ...(spontaneous
          ? { areaOfInterest: str(area) }
          : {
              answers: questions.map((q) => ({
                question: q.question,
                answer: answers[q.question].trim(),
              })),
            }),
      };
      setDone(
        await careersFetch<ApplyResult>(endpoint, { method: 'POST', body }),
      );
    } catch (e) {
      setError(
        e instanceof CareersApiError || e instanceof Error
          ? e.message
          : 'Não foi possível enviar a candidatura.',
      );
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div
        role="status"
        className="rounded-card border border-border bg-surface p-6 text-center"
      >
        <CheckCircle2 className="mx-auto text-success" size={36} aria-hidden />
        <h2 className="mt-3 font-display text-xl font-bold text-ink">
          Candidatura enviada
        </h2>
        <p className="mt-2 font-body text-sm text-ink-muted">
          Enviámos um e-mail de confirmação. Guarde o link abaixo para
          acompanhar o estado.
        </p>
        <Link
          href={`/carreiras/estado/${done.trackingToken}`}
          className="mt-4 inline-block rounded-control bg-brand px-4 py-2 font-body text-sm font-semibold text-white"
        >
          Acompanhar a minha candidatura
        </Link>
        <p className="mt-4 font-body text-xs text-ink-muted">
          <Link href={`/carreiras/${portalSlug}`} className="underline">
            Ver outras vagas
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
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

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Nome completo *" htmlFor="pa-name">
          <Input
            id="pa-name"
            value={fullName}
            maxLength={200}
            autoComplete="name"
            onChange={(e) => setFullName(e.target.value)}
          />
        </FormField>
        <FormField label="E-mail *" htmlFor="pa-email">
          <Input
            id="pa-email"
            type="email"
            value={email}
            maxLength={200}
            autoComplete="email"
            onChange={(e) => setEmail(e.target.value)}
          />
        </FormField>
        <FormField label="Telefone" htmlFor="pa-phone">
          <Input
            id="pa-phone"
            type="tel"
            value={phone}
            maxLength={40}
            autoComplete="tel"
            onChange={(e) => setPhone(e.target.value)}
          />
        </FormField>
        <FormField label="Nacionalidade" htmlFor="pa-nat">
          <Input
            id="pa-nat"
            value={nationality}
            maxLength={100}
            onChange={(e) => setNationality(e.target.value)}
          />
        </FormField>
        <FormField label="Residência" htmlFor="pa-res">
          <Input
            id="pa-res"
            value={residence}
            maxLength={200}
            onChange={(e) => setResidence(e.target.value)}
          />
        </FormField>
        {spontaneous && (
          <FormField label="Área de interesse" htmlFor="pa-area">
            <Input
              id="pa-area"
              value={area}
              maxLength={200}
              onChange={(e) => setArea(e.target.value)}
            />
          </FormField>
        )}
      </div>

      <FormField label="CV (PDF ou Word, até 3 MB) *" htmlFor="pa-cv">
        <input
          id="pa-cv"
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="block w-full font-body text-sm text-ink file:mr-3 file:rounded-control file:border-0 file:bg-brand file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white"
          onChange={(e) => setCv(e.target.files?.[0] ?? null)}
        />
      </FormField>

      <FormField label="Carta de apresentação" htmlFor="pa-cover">
        <Textarea
          id="pa-cover"
          rows={4}
          className="w-full"
          maxLength={5000}
          value={coverLetter}
          onChange={(e) => setCoverLetter(e.target.value)}
        />
      </FormField>
      <FormField label="Portefólio (ligação)" htmlFor="pa-port">
        <Input
          id="pa-port"
          type="url"
          value={portfolio}
          maxLength={500}
          placeholder="https://"
          onChange={(e) => setPortfolio(e.target.value)}
        />
      </FormField>

      {questions.map((q, i) => (
        <FormField
          key={q.question}
          label={`${q.question} *`}
          htmlFor={`pa-q${i}`}
        >
          {q.type === 'YES_NO' ? (
            <select
              id={`pa-q${i}`}
              className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 font-body text-sm text-field-ink"
              value={answers[q.question] ?? ''}
              onChange={(e) =>
                setAnswers((a) => ({ ...a, [q.question]: e.target.value }))
              }
            >
              <option value="">— Selecionar —</option>
              <option value="YES">Sim</option>
              <option value="NO">Não</option>
            </select>
          ) : (
            <Input
              id={`pa-q${i}`}
              type={q.type === 'NUMBER' ? 'number' : 'text'}
              maxLength={1000}
              value={answers[q.question] ?? ''}
              onChange={(e) =>
                setAnswers((a) => ({ ...a, [q.question]: e.target.value }))
              }
            />
          )}
        </FormField>
      ))}

      {/* Isco anti-robô: fora do ecrã, fora da navegação por teclado e dos leitores de ecrã. */}
      <div
        aria-hidden
        className="absolute -left-[9999px] h-0 w-0 overflow-hidden"
      >
        <label htmlFor="pa-website">Não preencher</label>
        <input
          id="pa-website"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <label className="flex items-start gap-2 rounded-card border border-border bg-surface-sunken p-3 font-body text-sm text-ink">
        <input
          type="checkbox"
          className="mt-0.5"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
        />
        <span>
          Autorizo expressamente o tratamento dos meus dados pessoais, incluindo
          o CV, para fins de recrutamento e seleção, durante o prazo de retenção
          definido pela empresa (Lei n.º 22/11). Sei que posso retirar o
          consentimento e pedir a eliminação dos dados a qualquer momento.
        </span>
      </label>

      <Button type="submit" disabled={busy}>
        {busy ? 'A enviar…' : 'Enviar candidatura'}
      </Button>
    </form>
  );
}
