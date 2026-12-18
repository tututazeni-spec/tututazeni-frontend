// components/recruitment/CandidateFormModal.tsx
// Modal "Novo candidato" (registo manual pelo RH). Exige confirmar que o candidato deu
// consentimento para o tratamento dos dados (Lei n.º 22/11) — o backend recusa sem isso.

'use client';

import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import {
  useCreateCandidate,
  type CandidateInput,
} from '@/hooks/useRecruitment';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Textarea } from '@/components/ui/Textarea';
import { SOURCE_LABEL } from './constants';

export interface CandidateFormModalProps {
  onClose: () => void;
}

const str = (v: string): string | undefined => v.trim() || undefined;
const list = (v: string): string[] | undefined => {
  const out = v
    .split(/[\n,]/)
    .map((x) => x.trim())
    .filter(Boolean);
  return out.length ? out : undefined;
};

export function CandidateFormModal({ onClose }: CandidateFormModalProps) {
  const notify = useToast();
  const create = useCreateCandidate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [nationality, setNationality] = useState('');
  const [residence, setResidence] = useState('');
  const [documentNumber, setDocumentNumber] = useState('');
  const [headline, setHeadline] = useState('');
  const [summary, setSummary] = useState('');
  const [skills, setSkills] = useState('');
  const [tags, setTags] = useState('');
  const [expectedSalary, setExpectedSalary] = useState('');
  const [availability, setAvailability] = useState('');
  const [mobility, setMobility] = useState('');
  const [source, setSource] = useState<string>('MANUAL');
  const [sourceDetail, setSourceDetail] = useState('');
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState('');

  const submit = () => {
    setError('');
    if (!fullName.trim()) return setError('Indique o nome do candidato.');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      return setError('Indique um e-mail válido.');
    }
    if (!consent) {
      return setError(
        'Confirme que o candidato deu consentimento para o tratamento dos dados.',
      );
    }
    const salary =
      expectedSalary.trim() === '' ? undefined : Number(expectedSalary);
    if (salary !== undefined && !Number.isFinite(salary)) {
      return setError('A pretensão salarial deve ser um número.');
    }
    const body: CandidateInput = {
      fullName: fullName.trim(),
      email: email.trim(),
      phone: str(phone),
      nationality: str(nationality),
      residence: str(residence),
      documentNumber: str(documentNumber),
      headline: str(headline),
      summary: str(summary),
      skills: list(skills),
      tags: list(tags),
      expectedSalary: salary,
      availability: str(availability),
      mobility: str(mobility),
      source,
      sourceDetail: str(sourceDetail),
      consentObtained: true,
    };
    create.mutate(body, {
      onSuccess: () => {
        notify({ title: 'Candidato registado', intent: 'success' });
        onClose();
      },
      onError: (e) =>
        setError(e.message || 'Não foi possível registar o candidato.'),
    });
  };

  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title="Novo candidato"
        description="Registo manual de um candidato (indicação, headhunter, agência…)."
        className="max-h-[90vh] max-w-2xl overflow-y-auto"
      >
        <div className="mt-5 space-y-4">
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
            <FormField label="Nome completo *" htmlFor="cd-name">
              <Input
                id="cd-name"
                value={fullName}
                maxLength={200}
                onChange={(e) => setFullName(e.target.value)}
              />
            </FormField>
            <FormField label="E-mail *" htmlFor="cd-email">
              <Input
                id="cd-email"
                type="email"
                value={email}
                maxLength={200}
                onChange={(e) => setEmail(e.target.value)}
              />
            </FormField>
            <FormField label="Telefone" htmlFor="cd-phone">
              <Input
                id="cd-phone"
                value={phone}
                maxLength={40}
                onChange={(e) => setPhone(e.target.value)}
              />
            </FormField>
            <FormField
              label="BI / Passaporte"
              htmlFor="cd-doc"
              hint="Guardado cifrado; só o RH o vê."
            >
              <Input
                id="cd-doc"
                value={documentNumber}
                maxLength={50}
                onChange={(e) => setDocumentNumber(e.target.value)}
              />
            </FormField>
            <FormField label="Nacionalidade" htmlFor="cd-nat">
              <Input
                id="cd-nat"
                value={nationality}
                maxLength={100}
                onChange={(e) => setNationality(e.target.value)}
              />
            </FormField>
            <FormField label="Residência" htmlFor="cd-res">
              <Input
                id="cd-res"
                value={residence}
                maxLength={200}
                onChange={(e) => setResidence(e.target.value)}
              />
            </FormField>
          </div>

          <FormField label="Título profissional" htmlFor="cd-head">
            <Input
              id="cd-head"
              value={headline}
              maxLength={200}
              onChange={(e) => setHeadline(e.target.value)}
            />
          </FormField>
          <FormField label="Resumo" htmlFor="cd-sum">
            <Textarea
              id="cd-sum"
              rows={3}
              className="w-full"
              maxLength={5000}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Competências"
              htmlFor="cd-skills"
              hint="Separadas por vírgula."
            >
              <Input
                id="cd-skills"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
              />
            </FormField>
            <FormField
              label="Etiquetas"
              htmlFor="cd-tags"
              hint="Separadas por vírgula."
            >
              <Input
                id="cd-tags"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
              />
            </FormField>
            <FormField label="Pretensão salarial (Kz)" htmlFor="cd-sal">
              <Input
                id="cd-sal"
                type="number"
                min={0}
                value={expectedSalary}
                onChange={(e) => setExpectedSalary(e.target.value)}
              />
            </FormField>
            <FormField label="Disponibilidade" htmlFor="cd-avail">
              <Input
                id="cd-avail"
                value={availability}
                maxLength={100}
                onChange={(e) => setAvailability(e.target.value)}
              />
            </FormField>
            <FormField label="Mobilidade" htmlFor="cd-mob">
              <Input
                id="cd-mob"
                value={mobility}
                maxLength={200}
                onChange={(e) => setMobility(e.target.value)}
              />
            </FormField>
            <FormField label="Origem" htmlFor="cd-source">
              <NativeSelect
                id="cd-source"
                className="w-full"
                value={source}
                onChange={(e) => setSource(e.target.value)}
              >
                {Object.entries(SOURCE_LABEL).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
          </div>
          <FormField
            label="Detalhe da origem"
            htmlFor="cd-srcd"
            hint="Ex.: nome de quem indicou."
          >
            <Input
              id="cd-srcd"
              value={sourceDetail}
              maxLength={200}
              onChange={(e) => setSourceDetail(e.target.value)}
            />
          </FormField>

          <label className="flex items-start gap-2 rounded-card border border-border bg-surface-sunken p-3 font-body text-sm text-ink">
            <input
              type="checkbox"
              className="mt-0.5"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            <span>
              Confirmo que o candidato foi informado e deu consentimento
              expresso para o tratamento dos seus dados pessoais neste processo
              de recrutamento (Lei n.º 22/11).
            </span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button intent="ghost" type="button" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="button" disabled={create.isPending} onClick={submit}>
              {create.isPending ? 'A guardar…' : 'Registar candidato'}
            </Button>
          </div>
        </div>
      </ModalContent>
    </Modal>
  );
}
