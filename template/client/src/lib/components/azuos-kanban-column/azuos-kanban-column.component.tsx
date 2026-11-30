import { type LucideIcon, Pencil, Plus } from 'lucide-react';
import { type ReactNode, useState } from 'react';

import { type AzuosCardTone, cardToneClasses } from '../../utils/card-tone.util';
import { cn } from '../../utils/cn.util';
import { readDragItem } from '../../utils/drag-item.util';

/**
 * UMA COLUNA DE QUADRO (kanban): título com contagem, os cartões e o "Adicionar" no fim.
 *
 * Genérica: não sabe se o cartão é tarefa ou projeto. Recebe os cartões prontos em `children`
 * e avisa `onDropItem` com o identificador do cartão solto nela (ver `drag-item.util.ts`) —
 * quem decide o que "mover para esta coluna" significa é a tela.
 *
 * O destaque enquanto um cartão passa por cima é estado PURAMENTE visual, e por isso mora
 * aqui num `useState`.
 *
 * As colunas moram no `AzuosKanbanBoard`, que dá a altura até o fim da tela e a navegação de lado
 * (setas, indicador de posição, parada por coluna). Lá a coluna estica até a altura do quadro —
 * o lugar de soltar um cartão vai até embaixo — e o miolo dela rola por dentro. O `aria-label` da
 * coluna é o nome dela no indicador do quadro.
 */
export type AzuosKanbanColumnTone = AzuosCardTone;

export type AzuosKanbanColumnProps = {
  data: { title: string; count: number };
  /**
   * `icon`: o desenho da etapa, quando ela é cadastrável (o status de uma solicitação). `tone`:
   * qualquer tom de card da marca — o semântico (`warning`) ou o matiz (`plum`).
   */
  ui?: {
    tone?: AzuosKanbanColumnTone;
    icon?: LucideIcon;
    addLabel?: string;
    className?: string;
  };
  /** `onEdit`: o lápis no cabeçalho, para a etapa que se edita. Sem ele, não há lápis. */
  actions?: { onDropItem?: (id: string) => void; onAdd?: () => void; onEdit?: () => void };
  children?: ReactNode;
};

export function AzuosKanbanColumn({ data, ui, actions, children }: AzuosKanbanColumnProps) {
  const [isOver, setIsOver] = useState(false);
  const canDrop = Boolean(actions?.onDropItem);

  return (
    <section
      aria-label={data.title}
      data-slot="kanban-column"
      /* `max-h-full` + o miolo que rola: num quadro de altura fixa, a coluna comprida rola por
         dentro, e a página não cresce para baixo. Num quadro sem altura, nada muda. */
      className={cn(
        'rounded-surface bg-mantle flex max-h-full min-h-0 w-72 shrink-0 flex-col sm:w-80',
        isOver && 'bg-accent',
        ui?.className,
      )}
      onDragOver={(event) => {
        if (!canDrop) return;
        event.preventDefault();
        setIsOver(true);
      }}
      onDragLeave={() => setIsOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setIsOver(false);
        const id = readDragItem(event);
        if (id !== null) actions?.onDropItem?.(id);
      }}
    >
      <ColumnHeader data={data} ui={ui} actions={actions} />

      <div className="flex min-h-48 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain p-3">
        {children}
        {actions?.onAdd ? (
          <button
            type="button"
            onClick={actions.onAdd}
            className="control-md rounded-control border-input text-ink-500 hover:bg-accent hover:text-foreground flex items-center justify-center gap-1.5 border-2 border-dashed text-sm font-medium transition-colors"
          >
            <Plus aria-hidden="true" className="size-4" />
            {ui?.addLabel ?? 'Adicionar'}
          </button>
        ) : null}
      </div>
    </section>
  );
}

/** O cabeçalho na cor da etapa: o ícone, o nome, a contagem e o lápis quando dá para editar. */
function ColumnHeader({
  data,
  ui,
  actions,
}: Pick<AzuosKanbanColumnProps, 'data' | 'ui' | 'actions'>) {
  return (
    <header
      className={cn(
        'rounded-t-surface flex items-center justify-between gap-2 px-4 py-2.5 text-sm font-semibold',
        cardToneClasses(ui?.tone ?? 'neutral').dot,
      )}
    >
      <h2 className="flex min-w-0 items-center gap-2">
        {ui?.icon ? <ColumnIcon icon={ui.icon} /> : null}
        <span className="truncate">{data.title}</span>
      </h2>
      <span className="flex shrink-0 items-center gap-1">
        <span className="tabular-nums" aria-label={`${data.count} itens`}>
          {data.count}
        </span>
        {actions?.onEdit ? (
          <button
            type="button"
            onClick={actions.onEdit}
            aria-label={`Editar ${data.title}`}
            className="rounded-control focus-visible:ring-ring/50 inline-flex size-7 items-center justify-center focus-visible:ring-[3px] focus-visible:outline-none"
          >
            <Pencil aria-hidden="true" className="size-3.5" />
          </button>
        ) : null}
      </span>
    </header>
  );
}

/** O desenho chega por prop: criar o componente do ícone durante o render recriaria o nó a cada pintura. */
function ColumnIcon({ icon: Icon }: { icon: LucideIcon }) {
  return <Icon aria-hidden="true" className="size-4 shrink-0" />;
}
