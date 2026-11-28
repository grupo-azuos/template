import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { AzuosListToolbar, type AzuosListToolbarProps } from './azuos-list-toolbar.component';

function data(layout: 'table' | 'card'): AzuosListToolbarProps['data'] {
  return {
    layout,
    scroll: { loaded: 30, totalItems: 605 },
    pages: { page: 1, pageSize: 12, totalItems: 605 },
    noun: ['empresa', 'empresas'],
    gender: 'feminine',
  };
}

describe('AzuosListToolbar', () => {
  // feliz
  it('puts the format toggle on the left and the pages on the right, for the cards', () => {
    const onPageChange = vi.fn();
    render(<AzuosListToolbar data={data('card')} actions={{ onPageChange }} />);

    expect(screen.getByRole('group', { name: 'Formato da lista' })).toBeInTheDocument();
    expect(screen.getByText('1–12 de 605 empresas')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Próxima/ }));

    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  // feliz
  /* A tabela rola: no lugar das páginas fica a contagem do que já está à vista. */
  it('shows only the count for the table, which scrolls', () => {
    render(<AzuosListToolbar data={data('table')} actions={{ onPageChange: vi.fn() }} />);

    expect(screen.getByText('30 de 605 empresas')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Próxima/ })).not.toBeInTheDocument();
  });

  // triste
  /* O pé da tabela é do rodapé que rola: a barra de baixo não repete a contagem. */
  it('draws nothing at the bottom of the table', () => {
    const { container } = render(
      <AzuosListToolbar
        data={data('table')}
        ui={{ position: 'bottom' }}
        actions={{ onPageChange: vi.fn() }}
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  // triste
  it('repeats only the pages, without the toggle, at the foot of the cards', () => {
    render(
      <AzuosListToolbar
        data={data('card')}
        ui={{ position: 'bottom' }}
        actions={{ onPageChange: vi.fn() }}
      />,
    );

    expect(screen.queryByRole('group', { name: 'Formato da lista' })).not.toBeInTheDocument();
    expect(screen.getByText('Página 1 de 51')).toBeInTheDocument();
  });
});
