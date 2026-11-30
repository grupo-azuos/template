import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AzuosKanbanColumn } from '../azuos-kanban-column/azuos-kanban-column.component';
import { AzuosKanbanBoard, visibleRangeOf } from './azuos-kanban-board.component';

/* O jsdom não tem layout: cada coluna ganha uma caixa de 300px lado a lado, e a prateleira mostra
   `viewport` px a partir do `scrollLeft`. */
function layOut(viewport: number, columns: number) {
  const scroller = document.querySelector<HTMLElement>('[data-slot="kanban-board-columns"]');
  if (!scroller) throw new Error('no scroller');
  Object.defineProperty(scroller, 'clientWidth', { configurable: true, value: viewport });
  Object.defineProperty(scroller, 'scrollWidth', { configurable: true, value: columns * 316 });
  scroller.getBoundingClientRect = () => ({ left: 0, right: viewport, width: viewport }) as DOMRect;
  Array.from(scroller.children).forEach((child, index) => {
    (child as HTMLElement).getBoundingClientRect = () => {
      const left = index * 316 - scroller.scrollLeft;
      return { left, right: left + 300, width: 300 } as DOMRect;
    };
  });
  scroller.scrollBy = vi.fn();
  scroller.scrollTo = vi.fn();

  return scroller;
}

function renderBoard(count: number) {
  return render(
    <AzuosKanbanBoard ui={{ ariaLabel: 'Quadro de tarefas', isFillingHeight: false }}>
      {Array.from({ length: count }, (_, index) => (
        <AzuosKanbanColumn key={index} data={{ title: `Etapa ${index + 1}`, count: 0 }} />
      ))}
    </AzuosKanbanBoard>,
  );
}

async function settle() {
  await act(async () => {
    window.dispatchEvent(new Event('resize'));
    await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
  });
}

describe('AzuosKanbanBoard', () => {
  afterEach(() => vi.restoreAllMocks());

  // feliz
  it('shows the next arrow and the position of the columns in view', async () => {
    renderBoard(6);
    layOut(640, 6);
    await settle();

    expect(screen.getByRole('region', { name: 'Quadro de tarefas' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ver próximas colunas' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Ir para Etapa 1' })).toHaveAttribute(
      'aria-current',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Ir para Etapa 3' })).not.toHaveAttribute(
      'aria-current',
    );
    expect(screen.getByText('1–2 de 6')).toBeInTheDocument();
  });

  // feliz
  it('moves one column with the arrow and goes straight to a column from the indicator', async () => {
    renderBoard(6);
    const scroller = layOut(640, 6);
    await settle();

    fireEvent.click(screen.getByRole('button', { name: 'Ver próximas colunas' }));
    expect(scroller.scrollBy).toHaveBeenCalledWith(expect.objectContaining({ left: 300 }));

    fireEvent.click(screen.getByRole('button', { name: 'Ir para Etapa 5' }));
    expect(scroller.scrollTo).toHaveBeenCalledWith(expect.objectContaining({ left: 1264 }));
  });

  // triste
  /* Sem mais colunas à esquerda, a seta de voltar não existe para o teclado nem para o leitor. */
  it('hides the previous arrow while there is nothing to the left', async () => {
    renderBoard(6);
    layOut(640, 6);
    await settle();

    const previous = document.querySelector('[aria-label="Ver colunas anteriores"]');
    expect(previous).toBeDisabled();
    expect(previous).toHaveAttribute('aria-hidden', 'true');
  });

  // triste
  it('draws no navigation when every column is in view', async () => {
    renderBoard(2);
    layOut(1200, 2);
    await settle();

    expect(screen.queryByRole('navigation', { name: 'Colunas do quadro' })).toBeNull();
  });

  // feliz
  it('hides the native scrollbar and stops at each column', () => {
    renderBoard(3);
    const scroller = document.querySelector('[data-slot="kanban-board-columns"]');

    expect(scroller).toHaveClass('scrollbar-none', 'snap-x', 'snap-mandatory', '[&>*]:snap-start');
  });

  // triste
  /* Arrastar um cartão para outra coluna desliga a parada por coluna até soltar. */
  it('turns the column snap off while a card is dragged', () => {
    renderBoard(3);
    const scroller = document.querySelector('[data-slot="kanban-board-columns"]') as HTMLElement;

    fireEvent.dragStart(scroller.firstElementChild as HTMLElement);
    expect(scroller).not.toHaveClass('snap-mandatory');

    fireEvent.dragEnd(scroller.firstElementChild as HTMLElement);
    expect(scroller).toHaveClass('snap-mandatory');
  });
});

describe('visibleRangeOf', () => {
  // feliz
  it('reads the first and last column in view', () => {
    expect(
      visibleRangeOf([
        { label: 'a', isVisible: false },
        { label: 'b', isVisible: true },
        { label: 'c', isVisible: true },
      ]),
    ).toEqual({ first: 2, last: 3 });
  });

  // triste
  it('has no range when nothing is in view', () => {
    expect(visibleRangeOf([{ label: 'a', isVisible: false }])).toBeNull();
  });
});
