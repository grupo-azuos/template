import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { readShelf, revealInside, useHorizontalShelf } from './use-horizontal-shelf';

function box(scrollLeft: number) {
  const element = document.createElement('div');
  element.scrollLeft = scrollLeft;
  Object.defineProperty(element, 'clientWidth', { value: 600 });
  Object.defineProperty(element, 'scrollWidth', { value: 1200 });
  element.getBoundingClientRect = () => ({ left: 0, right: 600, width: 600 }) as DOMRect;
  ['A', 'B', 'C', 'D'].forEach((label, index) => {
    const child = document.createElement('section');
    child.setAttribute('aria-label', label);
    child.getBoundingClientRect = () => {
      const left = index * 300 - scrollLeft;
      return { left, right: left + 300, width: 300 } as DOMRect;
    };
    element.append(child);
  });

  return element;
}

function Shelf() {
  const { attach, isPanning, panHandlers } = useHorizontalShelf();

  return (
    <div ref={attach} data-testid="shelf" {...panHandlers}>
      <section aria-label="A">
        <button type="button">cartão</button>
      </section>
      <span data-testid="panning">{String(isPanning)}</span>
    </div>
  );
}

describe('readShelf', () => {
  // feliz
  it('tells which items are in view and that there is more to the right', () => {
    const shelf = readShelf(box(0));

    expect(shelf.items.map((item) => item.isVisible)).toEqual([true, true, false, false]);
    expect(shelf.canPrevious).toBe(false);
    expect(shelf.canNext).toBe(true);
  });

  // triste
  /* Rolado até o fim: nada à direita, e o item cortado pela metade conta como fora. */
  it('has nothing more to the right at the end, and a half-cut item is out of view', () => {
    const shelf = readShelf(box(600));

    expect(shelf.items.map((item) => item.label)).toEqual(['A', 'B', 'C', 'D']);
    expect(shelf.items.map((item) => item.isVisible)).toEqual([false, false, true, true]);
    expect(shelf.canPrevious).toBe(true);
    expect(shelf.canNext).toBe(false);
  });
});

describe('useHorizontalShelf panning', () => {
  // feliz
  it('pans the shelf when the mouse drags the background', () => {
    render(<Shelf />);
    const shelf = screen.getByTestId('shelf');
    shelf.scrollLeft = 100;

    act(() => {
      fireEvent.pointerDown(shelf, { pointerType: 'mouse', button: 0, clientX: 300, pointerId: 1 });
      fireEvent.pointerMove(shelf, { pointerType: 'mouse', clientX: 250, pointerId: 1 });
    });

    expect(shelf.scrollLeft).toBe(150);
    expect(screen.getByTestId('panning')).toHaveTextContent('true');

    act(() => {
      fireEvent.pointerUp(shelf, { pointerType: 'mouse', pointerId: 1 });
    });
    expect(screen.getByTestId('panning')).toHaveTextContent('false');
  });

  // triste
  /* O cartão e os botões têm o arrasto e o clique deles: começar ali não rola a prateleira. */
  it('does not pan when the drag starts on a button or a card, nor with touch', () => {
    render(<Shelf />);
    const shelf = screen.getByTestId('shelf');
    shelf.scrollLeft = 100;

    fireEvent.pointerDown(screen.getByRole('button', { name: 'cartão' }), {
      pointerType: 'mouse',
      button: 0,
      clientX: 300,
      pointerId: 1,
    });
    fireEvent.pointerMove(shelf, { pointerType: 'mouse', clientX: 200, pointerId: 1 });
    fireEvent.pointerDown(shelf, { pointerType: 'touch', button: 0, clientX: 300, pointerId: 2 });
    fireEvent.pointerMove(shelf, { pointerType: 'touch', clientX: 200, pointerId: 2 });

    expect(shelf.scrollLeft).toBe(100);
    expect(screen.getByTestId('panning')).toHaveTextContent('false');
  });
});

describe('revealInside', () => {
  function frame() {
    const element = document.createElement('div');
    element.scrollLeft = 100;
    element.getBoundingClientRect = () => ({ left: 0, right: 200 }) as DOMRect;
    element.scrollTo = vi.fn();
    return element;
  }

  // feliz
  /* A opção escolhida além da borda direita entra rolando só o que falta. */
  it('scrolls just enough to bring a hidden item into view', () => {
    const box = frame();
    const target = document.createElement('button');
    target.getBoundingClientRect = () => ({ left: 220, right: 300 }) as DOMRect;

    revealInside(box, target, 'auto');

    expect(box.scrollTo).toHaveBeenCalledWith({ left: 200, behavior: 'auto' });
  });

  // triste
  it('does not move when the item is already in view', () => {
    const box = frame();
    const target = document.createElement('button');
    target.getBoundingClientRect = () => ({ left: 20, right: 80 }) as DOMRect;

    revealInside(box, target, 'auto');

    expect(box.scrollTo).not.toHaveBeenCalled();
  });
});
