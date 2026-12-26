// components/administracao/ModulesTab.tsx
// 20.6 Configurações por módulo: cartões com interruptor (liga/desliga mantendo os dados) e
// página de parâmetros por módulo gerada a partir do catálogo do servidor.
'use client';

import { useState } from 'react';
import { ArrowLeft, Sliders } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import {
  useModuleDetail,
  useModules,
  useResetModuleSetting,
  useSetModuleActivation,
  useSetModuleSetting,
} from '@/hooks/useAdministration';
import { useHasRole } from '@/hooks/useCurrentRole';
import { useToast } from '@/providers/ToastProvider';
import { ADM_MANAGE_ROLES } from './constants';
import { SettingField } from './SettingField';
import { errMsg, Panel, SectionTitle } from './shared';
import type { ModuleRow } from './types';

import { t } from './i18n';
function ModuleDetailView({
  module,
  label,
  canManage,
  onBack,
}: {
  module: string;
  label: string;
  canManage: boolean;
  onBack: () => void;
}) {
  const toast = useToast();
  const q = useModuleDetail(module);
  const set = useSetModuleSetting();
  const reset = useResetModuleSetting();
  const fail = (e: Error) => toast({ title: errMsg(e), intent: 'danger' });
  return (
    <div className="space-y-4">
      <SectionTitle
        title={label}
        hint={t(
          'Se um parâmetro não for alterado, o módulo comporta-se como até aqui.',
        )}
        action={
          <Button intent="ghost" onClick={onBack}>
            <ArrowLeft size={16} aria-hidden /> {t('Voltar')}
          </Button>
        }
      />
      <QueryBoundary query={q}>
        {(d) => (
          <Panel>
            {d.items.map((item) => (
              <SettingField
                key={`${item.key}:${String(item.value)}`}
                item={item}
                disabled={!canManage}
                pending={set.isPending}
                onSave={(value) =>
                  set.mutate(
                    { module, key: item.key, value },
                    {
                      onSuccess: () =>
                        toast({
                          title: t('Parâmetro guardado'),
                          intent: 'success',
                        }),
                      onError: fail,
                    },
                  )
                }
                onReset={() =>
                  reset.mutate(
                    { module, key: item.key },
                    {
                      onSuccess: () =>
                        toast({
                          title: t('Valor por defeito reposto'),
                          intent: 'success',
                        }),
                      onError: fail,
                    },
                  )
                }
              />
            ))}
          </Panel>
        )}
      </QueryBoundary>
    </div>
  );
}

export function ModulesTab() {
  const canManage = useHasRole(ADM_MANAGE_ROLES);
  const toast = useToast();
  const q = useModules();
  const activation = useSetModuleActivation();
  const [open, setOpen] = useState<ModuleRow | null>(null);
  const [confirm, setConfirm] = useState<ModuleRow | null>(null);

  if (open)
    return (
      <ModuleDetailView
        module={open.module}
        label={open.label}
        canManage={canManage}
        onBack={() => setOpen(null)}
      />
    );

  const toggle = (m: ModuleRow, enabled: boolean) =>
    activation.mutate(
      { subject: m.subject, enabled },
      {
        onSuccess: () =>
          toast({
            title: enabled
              ? t('Módulo ligado')
              : t('Módulo desligado — os dados mantêm-se'),
            intent: 'success',
          }),
        onError: (e) => toast({ title: errMsg(e), intent: 'danger' }),
      },
    );

  return (
    <div className="space-y-4">
      <SectionTitle
        title={t('Configurações por módulo')}
        hint={t(
          'Ligue ou desligue módulos e ajuste o comportamento de cada um para a sua empresa.',
        )}
      />
      <QueryBoundary query={q}>
        {(d) =>
          d.data.length === 0 ? (
            <EmptyState icon={Sliders} title={t('Sem módulos configuráveis')} />
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {d.data.map((m) => (
                <Panel key={m.module} className={m.enabled ? '' : 'opacity-70'}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-sm font-bold text-ink">
                        {m.label}
                      </h3>
                      <p className="font-body text-xs text-ink-muted">
                        {m.settingsCount} parâmetro(s) · {m.customized}{' '}
                        personalizado(s)
                      </p>
                    </div>
                    {!m.licensed ? (
                      <Badge intent="warning">{t('Bloqueado')}</Badge>
                    ) : !m.planAllowed && !m.enabled ? (
                      <Badge intent="warning">{t('Fora do plano')}</Badge>
                    ) : (
                      <label className="flex items-center gap-2 font-body text-xs text-ink">
                        <Checkbox
                          checked={m.enabled}
                          disabled={!canManage || activation.isPending}
                          aria-label={t('Módulo {name} ligado', {
                            name: m.label,
                          })}
                          onChange={(e) =>
                            e.target.checked ? toggle(m, true) : setConfirm(m)
                          }
                        />
                        {m.enabled ? t('Ligado') : t('Desligado')}
                      </label>
                    )}
                  </div>
                  <div className="mt-3">
                    <Button
                      intent="secondary"
                      size="sm"
                      onClick={() => setOpen(m)}
                    >
                      {t('Definições')}
                    </Button>
                  </div>
                </Panel>
              ))}
            </div>
          )
        }
      </QueryBoundary>
      {confirm && (
        <ConfirmDialog
          title={t('Desligar {name}?', { name: confirm.label })}
          message={t(
            'O módulo deixa de aparecer no menu para todos, mas os dados mantêm-se e voltam quando o ligar de novo.',
          )}
          confirmLabel={t('Desligar')}
          destructive
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            toggle(confirm, false);
            setConfirm(null);
          }}
        />
      )}
    </div>
  );
}
