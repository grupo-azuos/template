import { ChevronLeft, ChevronRight } from 'lucide-react';

import { cn } from '../../utils/cn.util';

/**
 * A SETA DE UMA FILEIRA QUE ROLA DE LADO — a indicação discreta de que há mais coisa daquele lado
 * (as colunas do quadro kanban, as opções de um segmentado que não cabem numa linha).
 *
 * Só aparece do lado que tem mais (`state.isShown`). Escondida, ela continua ocupando o lugar —
 * a fileira não pula quando a seta some —, mas sai do foco e da leitura de tela. Mora AO LADO da
 * fileira, nunca por cima dela: não cobre opção nem cartão.
 *
 * Pílula cinza cheia (o secundário do padrão Apple), no degrau `sm` da régua (32px): cabe ao lado
 * de um controle de 40px (o segmentado) sem crescer a altura dele, e é um alvo que se acerta.
 */
export type AzuosScrollArrowProps = {
  data: { label: string };
  ui: { direction: 'previous' | 'next'; className?: string };
  state: { isShown: boolean };
  actions: { onClick: () => void };
};

export function AzuosScrollArrow({ data, ui, state, actions }: AzuosScrollArrowProps) {
  const Icon = ui.direction === 'previous' ? ChevronLeft : ChevronRight;

  return (
    <button
      type="button"
      aria-label={data.label}
      aria-hidden={state.isShown ? undefined : true}
      tabIndex={state.isShown ? undefined : -1}
      disabled={!state.isShown}
      onClick={actions.onClick}
      data-slot="scroll-arrow"
      className={cn(
        'rounded-button bg-muted text-foreground hover:bg-hover-veil inline-flex shrink-0 items-center justify-center transition-opacity duration-200 motion-reduce:transition-none',
        'focus-visible:ring-ring/50 focus-visible:ring-3 focus-visible:outline-none',
        'control-icon-sm',
        state.isShown ? 'opacity-100' : 'pointer-events-none opacity-0',
        ui.className,
      )}
    >
      <Icon aria-hidden="true" className="size-4" />
    </button>
  );
}
