import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Clock } from 'lucide-react';

import { AzuosKanbanColumn } from './azuos-kanban-column.component';

function dropEvent(id: string) {
  return { dataTransfer: { getData: () => id, setData: vi.fn() } };
}

describe('AzuosKanbanColumn', () => {
  // feliz
  it('shows the title, the count and the cards', () => {
    render(
      <AzuosKanbanColumn data={{ title: 'Testes', count: 2 }}>
        <p>Cartão A</p>
        <p>Cartão B</p>
      </AzuosKanbanColumn>,
    );

    expect(screen.getByRole('region', { name: 'Testes' })).toBeInTheDocument();
    expect(screen.getByLabelText('2 itens')).toHaveTextContent('2');
    expect(screen.getByText('Cartão B')).toBeInTheDocument();
  });

  it('reports the id of the card dropped on it', () => {
    const onDropItem = vi.fn();
    render(<AzuosKanbanColumn data={{ title: 'Deploy', count: 0 }} actions={{ onDropItem }} />);

    fireEvent.drop(
      screen.getByRole('region', { name: 'Deploy' }),
      dropEvent('00000000-0000-8000-8000-000000000007'),
    );

    expect(onDropItem).toHaveBeenCalledWith('00000000-0000-8000-8000-000000000007');
  });

  it('offers the add button with the label of the screen', () => {
    const onAdd = vi.fn();
    render(
      <AzuosKanbanColumn
        data={{ title: 'Pendente', count: 0 }}
        ui={{ addLabel: 'Nova tarefa' }}
        actions={{ onAdd }}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Nova tarefa' }));

    expect(onAdd).toHaveBeenCalled();
  });

  // triste
  it('ignores something dropped that is not a card', () => {
    const onDropItem = vi.fn();
    render(<AzuosKanbanColumn data={{ title: 'Deploy', count: 0 }} actions={{ onDropItem }} />);

    fireEvent.drop(screen.getByRole('region', { name: 'Deploy' }), dropEvent('texto'));

    expect(onDropItem).not.toHaveBeenCalled();
  });

  it('has no add button when the screen does not allow adding', () => {
    render(<AzuosKanbanColumn data={{ title: 'Concluído', count: 0 }} />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  /* O destaque enquanto um cartão passa por cima só existe onde soltar faz sentido: numa coluna
     sem `onDropItem`, o navegador nem recebe o `preventDefault` — e por isso não aceita o solto. */
  it('highlights while a card hovers over a column that accepts drops', () => {
    render(
      <AzuosKanbanColumn data={{ title: 'Deploy', count: 0 }} actions={{ onDropItem: vi.fn() }} />,
    );
    const column = screen.getByRole('region', { name: 'Deploy' });

    const dragOver = fireEvent.dragOver(column);
    expect(dragOver).toBe(false);
    expect(column.className).toContain('bg-accent');

    fireEvent.dragLeave(column);
    expect(column.className).not.toContain('bg-accent');
  });

  it('does not accept a drag over a column that cannot receive cards', () => {
    render(<AzuosKanbanColumn data={{ title: 'Concluído', count: 0 }} />);
    const column = screen.getByRole('region', { name: 'Concluído' });

    const dragOver = fireEvent.dragOver(column);

    expect(dragOver).toBe(true);
    expect(column.className).not.toContain('bg-accent');
  });

  it('paints the header with the tone of the stage', () => {
    render(<AzuosKanbanColumn data={{ title: 'Erro', count: 1 }} ui={{ tone: 'danger' }} />);

    expect(screen.getByRole('heading', { name: 'Erro' }).parentElement?.className).toContain(
      'bg-hue-red',
    );
  });

  // feliz
  it('shows the stage icon in a brand accent and edits the stage from the pencil', () => {
    const onEdit = vi.fn();
    render(
      <AzuosKanbanColumn
        data={{ title: 'Aguardando', count: 2 }}
        ui={{ tone: 'plum', icon: Clock }}
        actions={{ onEdit }}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Editar Aguardando' }));

    expect(onEdit).toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: 'Aguardando' }).querySelector('svg')).not.toBeNull();
    expect(screen.getByRole('heading', { name: 'Aguardando' }).parentElement?.className).toContain(
      'bg-hue-plum',
    );
  });

  // triste
  it('offers no pencil on a stage that cannot be edited', () => {
    render(<AzuosKanbanColumn data={{ title: 'Sem status', count: 0 }} />);

    expect(screen.queryByRole('button', { name: /Editar/ })).not.toBeInTheDocument();
  });
});

/* Dentro do `AzuosKanbanBoard`, o nome da coluna é o que o indicador de posição lê. */
describe('AzuosKanbanColumn inside the board', () => {
  // feliz
  it('names itself for the board indicator and stretches to the board height', () => {
    render(<AzuosKanbanColumn data={{ title: 'Em análise', count: 3 }} />);
    const column = screen.getByRole('region', { name: 'Em análise' });

    expect(column).toHaveAttribute('data-slot', 'kanban-column');
    expect(column).toHaveClass('max-h-full', 'min-h-0', 'shrink-0');
  });

  // triste
  /* A coluna comprida rola por dentro: a página e o quadro não crescem para baixo. */
  it('scrolls its own cards instead of growing the board', () => {
    render(<AzuosKanbanColumn data={{ title: 'Em análise', count: 3 }} />);
    const body = screen.getByRole('region', { name: 'Em análise' }).lastElementChild;

    expect(body).toHaveClass('overflow-y-auto', 'flex-1', 'overscroll-contain');
  });
});
