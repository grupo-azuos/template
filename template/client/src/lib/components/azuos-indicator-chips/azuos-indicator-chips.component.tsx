import { Check, type LucideIcon } from 'lucide-react';

import { type AzuosCardTone, cardToneClasses, cardToneVeilOf } from '../../utils/card-tone.util';
import { cn } from '../../utils/cn.util';

/**
 * OS "OUTROS INDICADORES" DA TELA DE DADOS — a linha de selos logo abaixo dos cards principais.
 *
 * Os cards principais são poucos (quatro) e grandes; o que mais a tela sabe contar ("sem
 * descrição", "paradas há 30 dias", "novas da semana") vira selo: menor, simples, um ao lado do
 * outro, e QUEBRANDO LINHA quando são muitos — nunca uma faixa que esconde o resto à direita.
 *
 * Cada selo é ícone + rótulo + contagem, no TOM DO ASSUNTO: em repouso, o véu do tom por baixo
 * (`cardToneVeilOf`) e o ícone no tom; MARCADO, o tom cheio com o texto claro e o "✓" no lugar do
 * ícone — dá para ler o estado sem cor também. O comportamento é o dos cards: clicar filtra a lista
 * e o selo fica marcado; clicar de novo desmarca. Vários podem valer juntos, e somam com a busca e
 * os filtros (E) — quem guarda isso é o `useDataView`.
 *
 * Função pura de props: a tela diz quais existem, quantos cada um conta e quais estão marcados.
 */
export type AzuosIndicatorChip = {
  key: string;
  label: string;
  count: number;
  tone: AzuosCardTone;
  icon?: LucideIcon;
};

export type AzuosIndicatorChipsProps = {
  data: {
    items: AzuosIndicatorChip[];
    selectedKeys: readonly string[];
    /** O nome da linha, que aparece antes dos selos. @default 'Outros indicadores' */
    label?: string;
  };
  ui?: { className?: string };
  /** `isLoading`: as contagens ainda não chegaram — o selo aparece, sem número e sem clique. */
  state?: { isLoading?: boolean };
  actions: { onToggle: (key: string) => void };
};

export function AzuosIndicatorChips({ data, ui, state, actions }: AzuosIndicatorChipsProps) {
  if (data.items.length === 0) return null;

  const label = data.label ?? 'Outros indicadores';

  return (
    <section
      aria-label={label}
      data-slot="indicator-chips"
      className={cn('flex flex-wrap items-center gap-2', ui?.className)}
    >
      <span className="text-muted-foreground mr-1 text-sm font-medium">{label}</span>
      {data.items.map((item) => (
        <IndicatorChip
          key={item.key}
          data={{ item }}
          state={{ isSelected: data.selectedKeys.includes(item.key), isLoading: state?.isLoading }}
          actions={actions}
        />
      ))}
    </section>
  );
}

function IndicatorChip({
  data,
  state,
  actions,
}: {
  data: { item: AzuosIndicatorChip };
  state: { isSelected: boolean; isLoading?: boolean };
  actions: AzuosIndicatorChipsProps['actions'];
}) {
  const { item } = data;
  const tone = cardToneClasses(item.tone);
  const Icon = state.isSelected ? Check : item.icon;
  const count = state.isLoading ? '…' : item.count.toLocaleString('pt-BR');

  return (
    <button
      type="button"
      aria-pressed={state.isSelected}
      aria-label={`${item.label} ${count}: ${state.isSelected ? 'tirar o filtro' : 'filtrar a lista'}`}
      disabled={state.isLoading}
      onClick={() => actions.onToggle(item.key)}
      /* Em repouso, o véu do tom; marcado, o tom cheio (o `dot` do card: fundo + texto claro). */
      style={state.isSelected ? undefined : { backgroundColor: cardToneVeilOf(item.tone) }}
      className={cn(
        'control-sm rounded-chip inline-flex max-w-full items-center gap-1.5 px-3 text-sm font-medium',
        'focus-visible:ring-ring/50 transition-colors outline-none focus-visible:ring-[3px] disabled:cursor-default',
        state.isSelected ? tone.dot : 'text-foreground',
      )}
    >
      {Icon ? (
        <Icon
          aria-hidden="true"
          className={cn('size-3.5 shrink-0', !state.isSelected && tone.text)}
        />
      ) : null}
      <span className="truncate">{item.label}</span>
      <span className="font-semibold tabular-nums">{count}</span>
    </button>
  );
}
