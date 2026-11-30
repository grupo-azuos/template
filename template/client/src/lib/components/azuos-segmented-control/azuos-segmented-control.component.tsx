import { useCallback } from 'react';

import { useHorizontalShelf } from '../../hooks/use-horizontal-shelf/use-horizontal-shelf';
import { useSlidingIndicator } from '../../motion/use-sliding-indicator';
import { cn } from '../../utils/cn.util';
import { AzuosScrollArrow } from '../azuos-scroll-arrow/azuos-scroll-arrow.component';

/**
 * Um grupo de botões em que só um fica ligado — para trocar o RECORTE de uma tela ("Faltam
 * documentos", "Prontas para concluir").
 *
 * Botões lado a lado, e não um select: o recorte é a primeira pergunta da tela, e as opções
 * precisam estar à vista para a pessoa saber que existem. Num select, "Prontas para concluir"
 * ficaria escondido atrás de um clique que ninguém dá.
 *
 * O desenho é o segmentado da Trilha Azuos: um trilho no azul-claro do fundo, e a opção ligada
 * como uma "pastilha" branca com sombra, em azul e negrito — ligada se lê pelo relevo e pelo
 * peso, não só pela cor.
 *
 * `aria-pressed` diz ao leitor de tela qual está ligado.
 *
 * SEMPRE NUMA LINHA SÓ. Com muitas opções ou pouco espaço (um diálogo, o celular), o trilho
 * nunca quebra em duas linhas nem corta na borda: ele ROLA POR DENTRO, sem barra à vista, e a
 * indicação de que há mais são as SETAS pequenas ao lado do trilho — cada uma só aparece do lado
 * que tem mais opções, e anda quase uma largura do trilho. A opção escolhida está sempre à vista:
 * ao nascer ou ao mudar, o trilho rola até ela. O trilho também rola no trackpad e no dedo.
 */
export type AzuosSegmentedControlOption = { value: string; label: string };

export type AzuosSegmentedControlProps = {
  data: { value: string; options: AzuosSegmentedControlOption[] };
  ui: { ariaLabel: string; className?: string; variant?: 'default' | 'prominent' };
  state?: { isDisabled?: boolean };
  actions: { onChange: (value: string) => void };
};

export function AzuosSegmentedControl({ data, ui, state, actions }: AzuosSegmentedControlProps) {
  const isProminent = ui.variant === 'prominent';
  /* O fundo do escolhido DESLIZA até o novo, como o destaque do menu: a troca de aba se vê. */
  const indicatorRef = useSlidingIndicator<HTMLDivElement>({
    selector: '[aria-pressed="true"]',
    indicatorClass: isProminent
      ? 'rounded-full bg-primary'
      : 'rounded-full bg-segment-selected shadow-xs',
    attributes: ['aria-pressed'],
  });
  const { attach, canPrevious, canNext, onPrevious, onNext } = useHorizontalShelf({
    step: 'page',
    reveal: { selector: '[aria-pressed="true"]', key: data.value },
  });
  /* O trilho é o mesmo nó para o destaque que desliza e para a rolagem por dentro. */
  const attachTrack = useCallback(
    (node: HTMLDivElement | null) => {
      indicatorRef.current = node;
      attach(node);
    },
    [indicatorRef, attach],
  );
  const isOverflowing = canPrevious || canNext;

  return (
    <div
      data-slot="segmented-control"
      className={cn(
        'inline-flex max-w-full min-w-0 items-center gap-1',
        isProminent && 'w-full sm:w-auto',
        ui.className,
      )}
    >
      {isOverflowing ? (
        <AzuosScrollArrow
          data={{ label: 'Ver opções anteriores' }}
          ui={{ direction: 'previous' }}
          state={{ isShown: canPrevious }}
          actions={{ onClick: onPrevious }}
        />
      ) : null}
      <div
        ref={attachTrack}
        role="group"
        aria-label={ui.ariaLabel}
        className={cn(
          /* O trilho tem o tamanho das opções (padrão Apple), e não a largura da tela: uma pílula
             esticada com metade vazia parecia um campo. Quando não cabe, rola por dentro — numa
             linha só, sem a barra nativa (as setas do lado são a indicação). */
          'bg-muted inline-flex max-w-full min-w-0 scrollbar-none flex-nowrap gap-1 overflow-x-auto overflow-y-hidden overscroll-x-contain rounded-full p-1',
          /* O destacado tem respiro (`p-1`, desfeito pela margem) para o contorno de foco não ser
             cortado pela rolagem. */
          isProminent && '-m-1 flex-1 gap-2 bg-transparent sm:flex-none',
        )}
      >
        {data.options.map((option) => (
          <SegmentedOption
            key={option.value}
            data={{ option }}
            ui={{ isProminent }}
            state={{ isActive: option.value === data.value, isDisabled: state?.isDisabled }}
            actions={actions}
          />
        ))}
      </div>
      {isOverflowing ? (
        <AzuosScrollArrow
          data={{ label: 'Ver próximas opções' }}
          ui={{ direction: 'next' }}
          state={{ isShown: canNext }}
          actions={{ onClick: onNext }}
        />
      ) : null}
    </div>
  );
}

/** Uma opção: numa linha só, sem encolher — o trilho rola, a opção nunca é espremida. */
function SegmentedOption({
  data,
  ui,
  state,
  actions,
}: {
  data: { option: AzuosSegmentedControlOption };
  ui: { isProminent: boolean };
  state: { isActive: boolean; isDisabled?: boolean };
  actions: AzuosSegmentedControlProps['actions'];
}) {
  const { option } = data;

  return (
    <button
      type="button"
      aria-pressed={state.isActive}
      disabled={state.isDisabled}
      onClick={() => {
        if (state.isActive) return;
        actions.onChange(option.value);
      }}
      className={cn(
        'shrink-0 rounded-full px-3 py-1.5 text-sm whitespace-nowrap transition-[color,background-color,box-shadow] duration-200 disabled:cursor-not-allowed disabled:opacity-60',
        state.isActive
          ? 'text-foreground font-semibold'
          : 'text-muted-foreground hover:bg-hover-veil hover:text-foreground font-medium',
        ui.isProminent &&
          'control-lg focus-visible:outline-primary flex-auto px-5 text-base focus-visible:outline-2 focus-visible:outline-offset-2 sm:flex-none',
        ui.isProminent &&
          (state.isActive
            ? 'text-primary-foreground shadow-none'
            : 'bg-primary/10 text-ink-900 hover:bg-primary/20 hover:text-ink-900 shadow-none'),
      )}
    >
      {option.label}
    </button>
  );
}
