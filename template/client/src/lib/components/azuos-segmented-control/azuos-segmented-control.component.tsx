import { useSlidingIndicator } from '../../motion/use-sliding-indicator';
import { cn } from '../../utils/cn.util';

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
 * COM MUITAS OPÇÕES OU POUCO ESPAÇO (um diálogo, o celular), as opções QUEBRAM LINHA dentro do
 * trilho — nunca rolam de lado escondidas, nem cortam na borda do diálogo. O trilho tem o canto do
 * cartão (`rounded-surface`, 20px): numa linha só (40px de altura) é a mesma pílula de sempre, e em
 * duas ou mais linhas vira uma caixa de cantos redondos, em vez de um "estádio" que comia os cantos
 * das opções. Uma opção cujo nome sozinho não cabe na linha quebra o próprio texto.
 */
export type AzuosSegmentedControlOption = { value: string; label: string };

export type AzuosSegmentedControlProps = {
  data: { value: string; options: AzuosSegmentedControlOption[] };
  ui: { ariaLabel: string; className?: string; variant?: 'default' | 'prominent' };
  state?: { isDisabled?: boolean };
  actions: { onChange: (value: string) => void };
};

export function AzuosSegmentedControl({ data, ui, state, actions }: AzuosSegmentedControlProps) {
  /* O fundo do escolhido DESLIZA até o novo, como o destaque do menu: a troca de aba se vê. */
  const ref = useSlidingIndicator<HTMLDivElement>({
    selector: '[aria-pressed="true"]',
    indicatorClass:
      ui.variant === 'prominent'
        ? 'rounded-full bg-primary'
        : 'rounded-full bg-segment-selected shadow-xs',
    attributes: ['aria-pressed'],
  });

  return (
    <div
      ref={ref}
      role="group"
      aria-label={ui.ariaLabel}
      className={cn(
        /* O trilho tem o tamanho das opções (padrão Apple), e não a largura da tela: uma pílula
           esticada com metade vazia parecia um campo. Quando não cabe, as opções quebram linha. */
        'bg-muted rounded-surface inline-flex w-fit max-w-full flex-wrap gap-1 p-1',
        ui.variant === 'prominent' && 'w-full gap-2 bg-transparent p-0 sm:w-auto',
        ui.className,
      )}
    >
      {data.options.map((option) => {
        const isActive = option.value === data.value;

        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isActive}
            disabled={state?.isDisabled}
            onClick={() => {
              if (isActive) return;
              actions.onChange(option.value);
            }}
            className={cn(
              /* `max-w-full` + `break-words`: o nome que sozinho não cabe na linha quebra dentro
                 da opção, em vez de vazar do trilho. */
              'max-w-full shrink-0 rounded-full px-3 py-1.5 text-sm break-words transition-[color,background-color,box-shadow] duration-200 disabled:cursor-not-allowed disabled:opacity-60',
              isActive
                ? 'text-foreground font-semibold'
                : 'text-muted-foreground hover:bg-hover-veil hover:text-foreground font-medium',
              ui.variant === 'prominent' &&
                'control-lg focus-visible:outline-primary flex-auto px-5 text-base focus-visible:outline-2 focus-visible:outline-offset-2 sm:flex-none',
              ui.variant === 'prominent' &&
                (isActive
                  ? 'text-primary-foreground shadow-none'
                  : 'bg-primary/10 text-ink-900 hover:bg-primary/20 hover:text-ink-900 shadow-none'),
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
