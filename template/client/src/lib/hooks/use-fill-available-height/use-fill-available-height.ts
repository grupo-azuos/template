import { type RefObject, useLayoutEffect, useState } from 'react';

/**
 * A ALTURA QUE SOBRA ATÉ O FIM DA TELA, para um bloco que tem de ocupar o resto da página sem
 * deixar vão embaixo (o quadro kanban): do topo do bloco até o fim da área que rola, descontado o
 * respiro de baixo que a página já tem (o `padding-bottom` e a margem de cada caixa entre o bloco
 * e a área que rola).
 *
 * A conta é feita na posição do bloco DENTRO da área que rola, e não na tela: rolar a página não
 * muda a altura. Refaz quando a janela ou a área mudam de tamanho.
 *
 * `minHeight`: o piso, para a tela baixa (celular deitado) — abaixo dele a página rola, em vez de o
 * bloco virar uma tira inútil. Devolve `null` enquanto não mediu (o primeiro desenho, e o teste
 * sem layout): quem usa deixa a altura natural.
 */
export function useFillAvailableHeight(
  ref: RefObject<HTMLElement | null>,
  { minHeight = 320, isEnabled = true }: { minHeight?: number; isEnabled?: boolean } = {},
): number | null {
  const [height, setHeight] = useState<number | null>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || !isEnabled) return;
    const container = scrollContainerOf(element);

    const measure = () => setHeight(availableHeightOf(element, container, minHeight));
    measure();

    window.addEventListener('resize', measure);
    const observer =
      typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure);
    observer?.observe(container ?? document.documentElement);

    return () => {
      window.removeEventListener('resize', measure);
      observer?.disconnect();
    };
  }, [ref, minHeight, isEnabled]);

  return isEnabled ? height : null;
}

/** A caixa que rola a página (o `<main>` da casca); sem nenhuma, a própria janela. */
export function scrollContainerOf(element: HTMLElement): HTMLElement | null {
  let node = element.parentElement;
  while (node && node !== document.body) {
    const overflowY = getComputedStyle(node).overflowY;
    if (overflowY === 'auto' || overflowY === 'scroll') return node;
    node = node.parentElement;
  }

  return null;
}

/** O topo do bloco medido dentro da área que rola, sem a rolagem do momento. */
function topInside(element: HTMLElement, container: HTMLElement | null): number {
  const top = element.getBoundingClientRect().top;
  if (!container) return top + window.scrollY;

  return top - container.getBoundingClientRect().top - container.clientTop + container.scrollTop;
}

/** O respiro de baixo de cada caixa entre o bloco e a área que rola: padding, borda e margem. */
function bottomSpaceOf(element: HTMLElement, container: HTMLElement | null): number {
  let space = px(getComputedStyle(element).marginBottom);
  let node = element.parentElement;
  while (node && node !== document.body) {
    const style = getComputedStyle(node);
    space += px(style.paddingBottom);
    /* A área que rola mede por dentro da borda (`clientHeight`): a borda dela não entra na conta. */
    if (node === container) return space;
    space += borderBottomOf(style) + px(style.marginBottom);
    node = node.parentElement;
  }

  return space;
}

export function availableHeightOf(
  element: HTMLElement,
  container: HTMLElement | null,
  minHeight: number,
): number {
  const visible = container ? container.clientHeight : window.innerHeight;
  const free = visible - topInside(element, container) - bottomSpaceOf(element, container);

  return Math.max(minHeight, Math.floor(free));
}

/** A borda de baixo, só quando ela existe (sem estilo, a largura que sobra no estilo não conta). */
function borderBottomOf(style: CSSStyleDeclaration): number {
  if (!style.borderBottomStyle || style.borderBottomStyle === 'none') return 0;

  return px(style.borderBottomWidth);
}

function px(value: string): number {
  const number = Number.parseFloat(value);

  return Number.isFinite(number) ? number : 0;
}
