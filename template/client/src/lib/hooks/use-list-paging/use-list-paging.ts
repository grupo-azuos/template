import { useState } from 'react';

import { useMediaQueryBelow, XL_BREAKPOINT } from '../use-media-query/use-media-query';
import { useTableView } from '../use-table-view/use-table-view';

/**
 * COMO UMA LISTA É MOSTRADA — e o pedaço dela que vai para a tela (os dois modos do grupo,
 * design-governance §8).
 *
 * A largura decide o formato: no computador a lista é TABELA e cresce ao rolar; abaixo de `xl` ela
 * vira GRADE DE CARDS e anda por página — o mesmo ponto em que o `AzuosTableViewToggle` some, para
 * o botão nunca dizer "tabela" onde só há cards. No computador, quem prefere cards liga o
 * `AzuosTableViewToggle` (a preferência é do sistema inteiro, `use-table-view`).
 *
 * O corte é feito AQUI, e não no servidor: é para a lista que a tela já recebe inteira (até a
 * página máxima da API, `MAX_PAGE_SIZE`). Desenhar centenas de linhas de uma vez é o que deixa a
 * rolagem pesada; a lista que passa disso pagina no servidor e usa o `AzuosInfiniteScrollFooter`.
 *
 * Quem desenha a barra e os rodapés com este estado é o `AzuosListToolbar` (o toggle à esquerda,
 * a contagem e as páginas à direita) — ele recebe o `ListPagingView` como veio daqui.
 *
 * A página e a quantidade visível são DERIVADAS do tamanho da lista, nunca só guardadas: quem está
 * na página 5 e aperta um filtro que deixa duas páginas cai na 2, e não numa página vazia que
 * parece lista sem resultado.
 */
export type ListLayout = 'table' | 'card';

/** Quantas linhas entram a cada vez que a tabela cresce. */
const SCROLL_STEP = 30;

/** Quantos cards cabem numa página sem virar rolagem infinita disfarçada. */
export const CARD_PAGE_SIZE = 12;

export type ListPagingView = {
  layout: ListLayout;
  /** Para o rodapé da TABELA. */
  scroll: { loaded: number; totalItems: number; hasMore: boolean };
  /** Para o rodapé dos CARDS. */
  pages: { page: number; pageSize: number; totalItems: number; totalPages: number };
};

export type ListPaging<TRow> = ListPagingView & {
  /** O pedaço que vai para a tela. */
  visible: TRow[];
  actions: { onLoadMore: () => void; onPageChange: (page: number) => void };
};

export function useListPaging<TRow>(rows: readonly TRow[]): ListPaging<TRow> {
  const isNarrow = useMediaQueryBelow(XL_BREAKPOINT);
  const { forceCards } = useTableView();
  /* Quantidade visível e página são estado puramente visual — nada aqui busca dado. */
  const [visibleCount, setVisibleCount] = useState(SCROLL_STEP);
  const [page, setPage] = useState(1);

  const totalItems = rows.length;
  const layout: ListLayout = isNarrow || forceCards ? 'card' : 'table';

  const totalPages = Math.max(1, Math.ceil(totalItems / CARD_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const loaded = Math.min(visibleCount, totalItems);

  const visible =
    layout === 'card'
      ? rows.slice((safePage - 1) * CARD_PAGE_SIZE, safePage * CARD_PAGE_SIZE)
      : rows.slice(0, loaded);

  return {
    layout,
    visible,
    scroll: { loaded, totalItems, hasMore: loaded < totalItems },
    pages: { page: safePage, pageSize: CARD_PAGE_SIZE, totalItems, totalPages },
    actions: {
      onLoadMore: () => setVisibleCount((current) => current + SCROLL_STEP),
      /* Preso entre a primeira e a última: um botão não pode levar a uma página que não existe. */
      onPageChange: (next) => setPage(Math.min(Math.max(next, 1), totalPages)),
    },
  };
}
