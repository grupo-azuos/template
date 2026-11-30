import { ChevronLeft, ChevronRight } from 'lucide-react';
import { type ReactNode, useRef, useState } from 'react';

import { useFillAvailableHeight } from '../../hooks/use-fill-available-height/use-fill-available-height';
import {
  type HorizontalShelf,
  type ShelfItem,
  useHorizontalShelf,
} from '../../hooks/use-horizontal-shelf/use-horizontal-shelf';
import { cn } from '../../utils/cn.util';

/**
 * O QUADRO KANBAN — a fileira de colunas (`AzuosKanbanColumn`) que rola de lado.
 *
 * Existe porque a barra de rolagem nativa embaixo das colunas parecia que o quadro tinha sido
 * cortado, e sobrava um vão abaixo dela. Aqui:
 * - O QUADRO OCUPA A ALTURA QUE SOBRA ATÉ O FIM DA TELA, sem vão embaixo, e cada coluna rola por
 *   dentro (`useFillAvailableHeight`). Com `ui.isFillingHeight: false`, a altura é a de quem chama.
 * - A BARRA NATIVA SOME (`scrollbar-none`). No lugar dela, acima do quadro, à direita: as SETAS,
 *   que só aparecem do lado que tem mais colunas, e o INDICADOR DE POSIÇÃO — uma pílula por coluna,
 *   alongada e escura nas colunas à vista, um ponto cinza nas outras; clicar leva até a coluna. Com
 *   todas as colunas à vista, a navegação nem aparece.
 * - A ROLAGEM PARA EM CADA COLUNA (`scroll-snap`): a seta anda uma coluna, e o trackpad e o dedo
 *   param sempre com uma coluna inteira na borda, nunca cortada no meio.
 * - ARRASTAR O FUNDO COM O MOUSE ROLA O QUADRO (no toque e no trackpad a rolagem já é nativa). O
 *   cartão continua se arrastando para outra coluna: o arrasto do fundo não começa em cima dele.
 *
 * Nada cobre as colunas: as setas moram na barra de cima, não por cima dos cartões (o hover nunca
 * cobre informação). Sem gradiente, sem vidro — o padrão Apple do grupo.
 */
export type AzuosKanbanBoardProps = {
  ui?: {
    /** O nome do quadro para o leitor de tela ("Quadro de tarefas"). */
    ariaLabel?: string;
    className?: string;
    /** Ocupa a altura que sobra até o fim da tela (o padrão). `false`: a altura de quem chama. */
    isFillingHeight?: boolean;
    /** O piso da altura, em px, para a tela baixa: abaixo dele a página rola. */
    minHeight?: number;
    /** O que mora na barra de cima, à esquerda das setas (a legenda, um filtro do quadro). */
    toolbar?: ReactNode;
  };
  /** As colunas: `AzuosKanbanColumn`, cada uma com o `aria-label` que vira o nome no indicador. */
  children?: ReactNode;
};

export function AzuosKanbanBoard({ ui, children }: AzuosKanbanBoardProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const height = useFillAvailableHeight(rootRef, {
    minHeight: ui?.minHeight,
    isEnabled: ui?.isFillingHeight ?? true,
  });
  /* `attach` à parte: o que vai no `ref` de uma caixa não se lê junto do resto no desenho. */
  const { attach, ...shelf } = useHorizontalShelf();

  return (
    <div
      ref={rootRef}
      role="region"
      aria-label={ui?.ariaLabel ?? 'Quadro'}
      data-slot="kanban-board"
      className={cn('flex min-h-0 flex-col gap-3', ui?.className)}
      style={height === null ? undefined : { height }}
    >
      <KanbanBoardNav data={{ items: shelf.items }} ui={{ toolbar: ui?.toolbar }} shelf={shelf} />
      <KanbanBoardColumns
        data={{ attach }}
        state={{ isPanning: shelf.isPanning }}
        actions={shelf.panHandlers}
      >
        {children}
      </KanbanBoardColumns>
    </div>
  );
}

/**
 * A fileira que rola de lado, sem a barra nativa, parando em cada coluna. Enquanto o fundo é
 * arrastado com o mouse ou um cartão vai para outra coluna, a parada sai do caminho (senão ela
 * puxaria de volta a cada movimento) e volta ao soltar.
 */
function KanbanBoardColumns({
  data: { attach },
  state,
  actions,
  children,
}: {
  data: { attach: HorizontalShelf['attach'] };
  state: { isPanning: boolean };
  actions: HorizontalShelf['panHandlers'];
  children?: ReactNode;
}) {
  /* Estado só visual: um cartão sendo arrastado para outra coluna. */
  const [isDraggingCard, setIsDraggingCard] = useState(false);
  const isSnapping = !state.isPanning && !isDraggingCard;

  return (
    <div
      ref={attach}
      data-slot="kanban-board-columns"
      className={cn(
        'flex min-h-0 flex-1 scrollbar-none items-stretch gap-4 overflow-x-auto overflow-y-hidden overscroll-x-contain',
        isSnapping ? 'snap-x snap-mandatory' : 'cursor-grabbing select-none',
        '[&>*]:snap-start',
      )}
      onDragStartCapture={() => setIsDraggingCard(true)}
      onDragEndCapture={() => setIsDraggingCard(false)}
      onDropCapture={() => setIsDraggingCard(false)}
      {...actions}
    >
      {children}
    </div>
  );
}

/**
 * A barra de cima: o que a tela mandar à esquerda, e à direita as setas com o indicador. Sem
 * coluna escondida de nenhum lado (tudo à vista), as setas e o indicador não aparecem.
 */
function KanbanBoardNav({
  data,
  ui,
  shelf,
}: {
  data: { items: ShelfItem[] };
  ui: { toolbar?: ReactNode };
  shelf: Omit<HorizontalShelf, 'attach'>;
}) {
  const hasHidden = shelf.canPrevious || shelf.canNext;
  if (!ui.toolbar && !hasHidden) return null;

  return (
    <div className="flex min-h-(--control-sm) shrink-0 flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">{ui.toolbar}</div>
      {hasHidden ? (
        <nav aria-label="Colunas do quadro" className="flex items-center gap-2">
          <KanbanArrow
            data={{ label: 'Ver colunas anteriores' }}
            state={{ isShown: shelf.canPrevious }}
            actions={{ onClick: shelf.onPrevious }}
          >
            <ChevronLeft aria-hidden="true" className="size-4" />
          </KanbanArrow>
          <KanbanPosition data={data} actions={{ onGoTo: shelf.onGoTo }} />
          <KanbanArrow
            data={{ label: 'Ver próximas colunas' }}
            state={{ isShown: shelf.canNext }}
            actions={{ onClick: shelf.onNext }}
          >
            <ChevronRight aria-hidden="true" className="size-4" />
          </KanbanArrow>
        </nav>
      ) : null}
    </div>
  );
}

/**
 * A seta: some (sem sair do lugar, para o indicador não pular) quando não há mais colunas daquele
 * lado. Escondida, sai também do foco e da leitura de tela.
 */
function KanbanArrow({
  data,
  state,
  actions,
  children,
}: {
  data: { label: string };
  state: { isShown: boolean };
  actions: { onClick: () => void };
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={data.label}
      aria-hidden={state.isShown ? undefined : true}
      tabIndex={state.isShown ? undefined : -1}
      disabled={!state.isShown}
      onClick={actions.onClick}
      className={cn(
        'control-icon-sm rounded-button bg-muted text-foreground hover:bg-hover-veil inline-flex items-center justify-center transition-opacity duration-200 motion-reduce:transition-none',
        'focus-visible:ring-ring/50 focus-visible:ring-3 focus-visible:outline-none',
        state.isShown ? 'opacity-100' : 'pointer-events-none opacity-0',
      )}
    >
      {children}
    </button>
  );
}

/** O primeiro e o último à vista, para o texto "2–4 de 7". */
export function visibleRangeOf(items: ShelfItem[]): { first: number; last: number } | null {
  const first = items.findIndex((item) => item.isVisible);
  if (first < 0) return null;
  const last = items.length - 1 - [...items].reverse().findIndex((item) => item.isVisible);

  return { first: first + 1, last: last + 1 };
}

/**
 * O INDICADOR DE POSIÇÃO: uma marca por coluna — a pílula alongada e escura é coluna à vista, o
 * ponto cinza é coluna fora. Cada marca é um botão que leva à coluna (o nome dela no leitor de
 * tela). O texto "2–4 de 7" diz o mesmo em palavras.
 */
function KanbanPosition({
  data,
  actions,
}: {
  data: { items: ShelfItem[] };
  actions: { onGoTo: (index: number) => void };
}) {
  const range = visibleRangeOf(data.items);

  return (
    <div className="flex items-center gap-2">
      <ol className="flex items-center">
        {data.items.map((item, index) => (
          <li key={`${item.label}-${index}`} className="flex">
            <button
              type="button"
              aria-label={`Ir para ${item.label}`}
              aria-current={item.isVisible ? 'true' : undefined}
              onClick={() => actions.onGoTo(index)}
              className="group/dot rounded-chip focus-visible:ring-ring/50 inline-flex h-6 items-center px-1 focus-visible:ring-3 focus-visible:outline-none"
            >
              <span
                aria-hidden="true"
                className={cn(
                  'block h-1.5 rounded-full transition-all duration-200 motion-reduce:transition-none',
                  item.isVisible
                    ? 'bg-foreground/70 w-4'
                    : 'bg-border group-hover/dot:bg-muted-foreground w-1.5',
                )}
              />
            </button>
          </li>
        ))}
      </ol>
      {range ? (
        <span className="text-muted-foreground text-xs tabular-nums" aria-live="polite">
          {range.first === range.last ? range.first : `${range.first}–${range.last}`} de{' '}
          {data.items.length}
        </span>
      ) : null}
    </div>
  );
}
