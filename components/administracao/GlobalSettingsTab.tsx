// components/administracao/GlobalSettingsTab.tsx
// 20.5 Configurações globais — só Super Admin. Parâmetros agrupados com descrição e «repor defeito».
// Segredos (chaves de API, SMTP) NÃO ficam aqui: vivem em variáveis de ambiente.
'use client';

import { Globe2 } from 'lucide-react';
import { AlertCard } from '@/components/ui/AlertCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import {
  useGlobalSettings,
  useResetGlobalSetting,
  useSetGlobalSetting,
} from '@/hooks/useAdministration';
import { useToast } from '@/providers/ToastProvider';
import { SettingField } from './SettingField';
import { errMsg, Panel, SectionTitle } from './shared';

import { t } from './i18n';
export function GlobalSettingsTab() {
  const toast = useToast();
  const q = useGlobalSettings();
  const set = useSetGlobalSetting();
  const reset = useResetGlobalSetting();
  const fail = (e: Error) => toast({ title: errMsg(e), intent: 'danger' });
  return (
    <div className="space-y-4">
      <SectionTitle
        title={t('Configurações globais')}
        hint={t(
          'Parâmetros que valem para toda a plataforma. Cada alteração fica registada com o valor antes e depois.',
        )}
      />
      <AlertCard
        variant="info"
        title={t('Segredos ficam fora daqui')}
        message={t(
          'Chaves de API, palavras-passe de e-mail e fornecedores de voz configuram-se em variáveis de ambiente, nunca nesta página.',
        )}
      />
      <QueryBoundary query={q}>
        {(d) =>
          d.groups.length === 0 ? (
            <EmptyState icon={Globe2} title={t('Sem parâmetros')} />
          ) : (
            <div className="space-y-4">
              {d.groups.map((g) => (
                <Panel key={g.group}>
                  <h3 className="mb-1 font-display text-sm font-bold text-ink">
                    {g.label}
                  </h3>
                  {g.items.map((item) => (
                    <SettingField
                      key={`${item.key}:${String(item.value)}`}
                      item={item}
                      pending={set.isPending}
                      onSave={(value) =>
                        set.mutate(
                          { key: item.key, value },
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
                        reset.mutate(item.key, {
                          onSuccess: () =>
                            toast({
                              title: t('Valor por defeito reposto'),
                              intent: 'success',
                            }),
                          onError: fail,
                        })
                      }
                    />
                  ))}
                </Panel>
              ))}
            </div>
          )
        }
      </QueryBoundary>
    </div>
  );
}
