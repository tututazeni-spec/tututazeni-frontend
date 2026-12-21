// components/health-safety/PositionProfileView.tsx
// Perfil de risco do cargo (10.4): para um cargo, mostra as categorias de risco a que está exposto
// e o que isso obriga — exames, EPI e formação. É o resultado das regras definidas nos formulários.
'use client';

import { useState } from 'react';
import { Briefcase } from 'lucide-react';
import { usePositionOptions } from '@/components/onboarding/planData';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { usePositionProfile } from '@/hooks/useHealthSafety';
import { EXAM_KIND, PPE_CATEGORY, RISK_CATEGORY } from './constants';

function Block({
  title,
  empty,
  children,
}: {
  title: string;
  empty: string;
  children: React.ReactNode[];
}) {
  return (
    <Card className="space-y-2 p-4">
      <h4 className="font-display text-sm font-bold text-ink">{title}</h4>
      {children.length === 0 ? (
        <p className="font-body text-sm text-ink-muted">{empty}</p>
      ) : (
        <ul className="space-y-1.5 font-body text-sm text-ink">{children}</ul>
      )}
    </Card>
  );
}

export function PositionProfileView() {
  const { options, loading } = usePositionOptions();
  const [pos, setPos] = useState('');
  const profile = usePositionProfile(pos ? Number(pos) : null);
  return (
    <div className="space-y-4">
      <div className="max-w-md">
        <FormField label="Cargo" htmlFor="pp-pos">
          <NativeSelect
            id="pp-pos"
            className="w-full"
            value={pos}
            disabled={loading}
            onChange={(e) => setPos(e.target.value)}
          >
            <option value="">Escolher cargo…</option>
            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </NativeSelect>
        </FormField>
      </div>
      {!pos ? (
        <EmptyState
          icon={Briefcase}
          title="Escolha um cargo"
          description="Veja os exames, EPI e formação que o cargo exige, conforme as regras definidas."
        />
      ) : (
        <QueryBoundary
          query={profile}
          errorTitle="Não foi possível carregar o perfil do cargo"
        >
          {(d) => (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-body text-sm text-ink-muted">
                  Exposição a:
                </span>
                {d.riskCategories.length === 0 ? (
                  <Badge intent="neutral">Sem riscos avaliados</Badge>
                ) : (
                  d.riskCategories.map((c) => (
                    <Badge key={c} intent="warning">
                      {RISK_CATEGORY[c]}
                    </Badge>
                  ))
                )}
              </div>
              <div className="grid gap-3 lg:grid-cols-3">
                <Block
                  title="Exames obrigatórios"
                  empty="Nenhum exame exigido."
                >
                  {d.examTypes.map((e) => (
                    <li key={e.id}>
                      {e.name}
                      <span className="text-ink-muted">
                        {' '}
                        · {EXAM_KIND[e.kind]}
                        {e.periodicityMonths
                          ? ` · ${e.periodicityMonths} meses`
                          : ''}
                      </span>
                    </li>
                  ))}
                </Block>
                <Block title="EPI obrigatório" empty="Nenhum EPI exigido.">
                  {d.ppeTypes.map((e) => (
                    <li key={e.id}>
                      {e.name}
                      <span className="text-ink-muted">
                        {' '}
                        · {PPE_CATEGORY[e.category]}
                      </span>
                    </li>
                  ))}
                </Block>
                <Block
                  title="Formação obrigatória"
                  empty="Nenhuma formação exigida."
                >
                  {d.trainingRequirements.map((e) => (
                    <li key={e.id}>
                      {e.name}
                      {e.validityMonths ? (
                        <span className="text-ink-muted">
                          {' '}
                          · válida {e.validityMonths} meses
                        </span>
                      ) : null}
                    </li>
                  ))}
                </Block>
              </div>
            </div>
          )}
        </QueryBoundary>
      )}
    </div>
  );
}
