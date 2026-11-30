import { type PointerEvent, useCallback, useEffect, useState } from 'react';

/**
 * A NAVEGAÇÃO DE UMA PRATELEIRA QUE ROLA DE LADO (as colunas do quadro kanban), sem depender da
 * barra de rolagem nativa — que, embaixo das colunas, parecia que o quadro tinha sido cortado.
 *
 * Diz quais itens estão À VISTA (para o indicador de posição), se há mais itens à esquerda ou à
 * direita (para as setas aparecerem só do lado que tem mais), anda UM ITEM por vez ou vai direto a
 * um item, e deixa ARRASTAR o fundo com o mouse para rolar (no toque e no trackpad a rolagem já é
 * nativa). Enquanto arrasta, a parada por item (`scroll-snap`) fica desligada — senão ela puxa de
 * volta a cada movimento — e volta ao soltar, encaixando no item mais perto.
 *
 * Os itens são os FILHOS DIRETOS da caixa que rola; o nome de cada um é o `aria-label` dele.
 */
export type ShelfItem = { label: string; isVisible: boolean };

export type HorizontalShelf = {
  /** Liga o gancho à caixa que rola (vai no `ref` dela). */
  attach: (node: HTMLDivElement | null) => void;
  items: ShelfItem[];
  canPrevious: boolean;
  canNext: boolean;
  isPanning: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onGoTo: (index: number) => void;
  panHandlers: {
    onPointerDown: (event: PointerEvent<HTMLDivElement>) => void;
    onPointerMove: (event: PointerEvent<HTMLDivElement>) => void;
    onPointerUp: (event: PointerEvent<HTMLDivElement>) => void;
    onPointerCancel: (event: PointerEvent<HTMLDivElement>) => void;
  };
};

/** Um item conta como "à vista" com pelo menos metade dele dentro da caixa. */
const VISIBLE_SHARE = 0.5;

/** Arrastar só começa a valer depois de alguns pixels: um clique parado continua sendo clique. */
const PAN_THRESHOLD_PX = 4;

/** Onde arrastar NÃO rola: o cartão (que se arrasta para outra coluna) e o que tem clique próprio. */
const NO_PAN_SELECTOR =
  '[draggable="true"], button, a, input, textarea, select, label, [role="button"], [contenteditable="true"]';

/**
 * Onde o arrasto do fundo começou, por caixa. Fica fora do React de propósito: muda a cada
 * movimento do mouse e não desenha nada — só a rolagem da própria caixa anda.
 */
type PanStart = { x: number; scrollLeft: number; pointerId: number; isMoving: boolean };

const panStarts = new WeakMap<Element, PanStart>();

type ShelfState = { items: ShelfItem[]; canPrevious: boolean; canNext: boolean };

const EMPTY: ShelfState = { items: [], canPrevious: false, canNext: false };

/** O retrato da prateleira agora: quem está à vista e se há mais de cada lado. */
export function readShelf(box: HTMLElement): ShelfState {
  const frame = box.getBoundingClientRect();
  const items = Array.from(box.children).map((child, index) => {
    const rect = child.getBoundingClientRect();
    const inside = Math.min(rect.right, frame.right) - Math.max(rect.left, frame.left);

    return {
      label: child.getAttribute('aria-label') ?? `Coluna ${index + 1}`,
      isVisible: rect.width > 0 && inside / rect.width >= VISIBLE_SHARE,
    };
  });

  return {
    items,
    canPrevious: box.scrollLeft > 1,
    canNext: box.scrollLeft + box.clientWidth < box.scrollWidth - 1,
  };
}

function isSameShelf(a: ShelfState, b: ShelfState): boolean {
  if (a.canPrevious !== b.canPrevious || a.canNext !== b.canNext) return false;
  if (a.items.length !== b.items.length) return false;

  return a.items.every(
    (item, index) =>
      item.label === b.items[index]?.label && item.isVisible === b.items[index]?.isVisible,
  );
}

/**
 * Quanto anda um passo. `item`: a largura de um item mais o vão (a coluna do quadro). `page`: quase
 * a largura à vista, deixando um pedaço do que já se via como referência (as opções de um
 * segmentado, que são pequenas demais para andar uma a uma).
 */
function stepOf(box: HTMLElement, step: ShelfStep = 'item'): number {
  if (step === 'page') return Math.max(box.clientWidth * 0.8, 1);
  const first = box.children[0];
  if (!first) return box.clientWidth;
  const gap = Number.parseFloat(getComputedStyle(box).columnGap) || 0;

  return first.getBoundingClientRect().width + gap;
}

function prefersReducedMotion(): boolean {
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

function scrollBehavior(): ScrollBehavior {
  return prefersReducedMotion() ? 'auto' : 'smooth';
}

export type ShelfStep = 'item' | 'page';

export type HorizontalShelfOptions = {
  step?: ShelfStep;
  /**
   * O item que tem de ficar À VISTA (a opção escolhida de um segmentado): o seletor dele e a chave
   * que, ao mudar, traz ele para dentro da caixa — sem isto a opção escolhida podia nascer
   * escondida fora da borda.
   */
  reveal?: { selector: string; key: string };
};

/** Traz o item para dentro da caixa, rolando o mínimo — só na horizontal, a página não se mexe. */
export function revealInside(box: HTMLElement, target: Element, behavior: ScrollBehavior): void {
  const frame = box.getBoundingClientRect();
  const rect = target.getBoundingClientRect();
  if (rect.left < frame.left) {
    box.scrollTo({ left: box.scrollLeft - (frame.left - rect.left), behavior });
    return;
  }
  if (rect.right > frame.right)
    box.scrollTo({ left: box.scrollLeft + (rect.right - frame.right), behavior });
}

export function useHorizontalShelf(options: HorizontalShelfOptions = {}): HorizontalShelf {
  const { step, reveal } = options;
  const revealSelector = reveal?.selector;
  const revealKey = reveal?.key;
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const [shelf, setShelf] = useState<ShelfState>(EMPTY);
  const [isPanning, setIsPanning] = useState(false);
  useEffect(() => {
    if (!box) return;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const next = readShelf(box);
        setShelf((current) => (isSameShelf(current, next) ? current : next));
      });
    };
    update();

    box.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    const resize = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(update);
    resize?.observe(box);
    /* Coluna que entra ou sai do quadro muda a contagem do indicador. */
    const mutation =
      typeof MutationObserver === 'undefined' ? undefined : new MutationObserver(update);
    mutation?.observe(box, { childList: true, attributes: true, attributeFilter: ['aria-label'] });

    return () => {
      cancelAnimationFrame(frame);
      box.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      resize?.disconnect();
      mutation?.disconnect();
    };
  }, [box]);

  useEffect(() => {
    const target = revealSelector ? box?.querySelector(revealSelector) : null;
    if (!box || !target) return;
    revealInside(box, target, 'auto');
  }, [box, revealSelector, revealKey]);

  const onPrevious = useCallback(() => {
    box?.scrollBy({ left: -stepOf(box, step), behavior: scrollBehavior() });
  }, [box, step]);

  const onNext = useCallback(() => {
    box?.scrollBy({ left: stepOf(box, step), behavior: scrollBehavior() });
  }, [box, step]);

  const onGoTo = useCallback(
    (index: number) => {
      const target = box?.children[index];
      if (!box || !target) return;
      /* Pela posição na tela, e não pelo `offsetLeft`: esse depende de qual caixa é a "posicionada". */
      const left =
        box.scrollLeft + target.getBoundingClientRect().left - box.getBoundingClientRect().left;
      box.scrollTo({ left, behavior: scrollBehavior() });
    },
    [box],
  );

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    if ((event.target as Element).closest(NO_PAN_SELECTOR)) return;
    const shelfBox = event.currentTarget;
    panStarts.set(shelfBox, {
      x: event.clientX,
      scrollLeft: shelfBox.scrollLeft,
      pointerId: event.pointerId,
      isMoving: false,
    });
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const shelfBox = event.currentTarget;
    const start = panStarts.get(shelfBox);
    if (!start || start.pointerId !== event.pointerId) return;
    const distance = event.clientX - start.x;
    if (!start.isMoving && Math.abs(distance) < PAN_THRESHOLD_PX) return;
    if (!start.isMoving) {
      start.isMoving = true;
      setIsPanning(true);
      shelfBox.setPointerCapture?.(event.pointerId);
    }
    shelfBox.scrollLeft = start.scrollLeft - distance;
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const shelfBox = event.currentTarget;
    const start = panStarts.get(shelfBox);
    panStarts.delete(shelfBox);
    if (!start?.isMoving) return;
    shelfBox.releasePointerCapture?.(event.pointerId);
    setIsPanning(false);
  };

  return {
    attach: setBox,
    items: shelf.items,
    canPrevious: shelf.canPrevious,
    canNext: shelf.canNext,
    isPanning,
    onPrevious,
    onNext,
    onGoTo,
    panHandlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp },
  };
}
