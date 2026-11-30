import { cn } from '../../utils/cn.util';
import { AzuosPaginationBar } from '../azuos-pagination-bar/azuos-pagination-bar.component';
import { AzuosTableViewToggle } from '../azuos-table-view-toggle/azuos-table-view-toggle.component';

/**
 * A BARRA DA LISTA — numa linha só, logo acima dela: à ESQUERDA o formato (`AzuosTableViewToggle`,
 * tabela ou cartões) e à DIREITA onde a pessoa está. Nos cartões, a barra de páginas ("1–12 de
 * 605 empresas · Anterior · Página 1 de 51 · Próxima"); na tabela, que rola, só a contagem ("30 de
 * 605 empresas") — o mesmo número do rodapé dela.
 *
 * É a barra de Empresas do paralegal, para toda lista do grupo. Antes cada tela montava a dela, e
 * cada uma saía num lugar: a contagem em cima numa, embaixo noutra, o exportar no meio. Exportar
 * (Excel, PDF) NÃO mora aqui: a barra fala da lista, não do relatório.
 *
 * `ui.position = 'bottom'`: a mesma barra no PÉ dos cartões, sem o toggle — quem chegou ao último
 * cartão troca de página sem rolar de volta. Na tabela o pé é do `AzuosInfiniteScrollFooter`, e
 * por isso a barra de baixo não aparece nela.
 *
 * Compositor puro: o estado vem do `useListPaging` (`lib/hooks/use-list-paging`), como ele o
 * devolve.
 */
export type AzuosListToolbarProps = {
  data: {
    layout: 'table' | 'card';
    /** Na tabela: quantas já estão à vista, de quantas. */
    scroll: { loaded: number; totalItems: number };
    /** Nos cartões: a página, o tamanho dela e o total. */
    pages: { page: number; pageSize: number; totalItems: number };
    /** O que está sendo contado, no singular e no plural: "tarefa" / "tarefas". */
    noun: [singular: string, plural: string];
    /** O gênero do substantivo, para "Nenhuma tarefa" concordar. @default 'masculine' */
    gender?: 'masculine' | 'feminine';
  };
  ui?: { position?: 'top' | 'bottom'; className?: string };
  state?: { isLoading?: boolean };
  actions: { onPageChange: (page: number) => void };
};

export function AzuosListToolbar({ data, ui, state, actions }: AzuosListToolbarProps) {
  if (ui?.position === 'bottom') {
    if (data.layout === 'table') return null;

    return (
      <div className={cn('flex justify-end', ui.className)}>
        <ListPosition data={data} state={state} actions={actions} />
      </div>
    );
  }

  return (
    <div
      data-slot="list-toolbar"
      className={cn('flex flex-wrap items-center justify-between gap-3', ui?.className)}
    >
      <AzuosTableViewToggle />
      {/* `ml-auto`: abaixo de `xl` o toggle some, e a contagem continua encostada à direita. */}
      <div className="ml-auto">
        <ListPosition data={data} state={state} actions={actions} />
      </div>
    </div>
  );
}

/** O lado direito: as páginas nos cartões, a contagem na tabela. */
function ListPosition({ data, state, actions }: Omit<AzuosListToolbarProps, 'ui'>) {
  if (data.layout === 'table') {
    const noun = data.scroll.totalItems === 1 ? data.noun[0] : data.noun[1];

    return (
      <span className="text-ink-500 text-xs tabular-nums" aria-live="polite">
        {data.scroll.loaded} de {data.scroll.totalItems} {noun}
      </span>
    );
  }

  return (
    <AzuosPaginationBar
      data={{
        page: data.pages.page,
        pageSize: data.pages.pageSize,
        total: data.pages.totalItems,
        noun: data.noun,
        gender: data.gender,
      }}
      state={{ isLoading: state?.isLoading }}
      actions={{ onPageChange: actions.onPageChange }}
      ui={{ className: 'gap-3 pt-0' }}
    />
  );
}
