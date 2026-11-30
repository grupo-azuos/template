import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { AzuosCollapsibleFilters } from './azuos-collapsible-filters.component';

function renderFilters(options: { activeCount?: number; hasFilter?: boolean } = {}) {
  const onClear = vi.fn();
  render(
    <AzuosCollapsibleFilters
      data={{
        label: 'Filtros das tarefas',
        activeCount: options.activeCount ?? 0,
        primary: <input aria-label="Buscar" />,
        toggles: <span>Mostrar</span>,
      }}
      state={{ hasFilter: options.hasFilter ?? false }}
      actions={{ onClear }}
    >
      <input aria-label="Status" />
    </AzuosCollapsibleFilters>,
  );

  return { onClear };
}

describe('AzuosCollapsibleFilters', () => {
  // feliz
  it('starts closed with the search and the toggles in sight', () => {
    renderFilters();

    expect(screen.getByRole('region', { name: 'Filtros das tarefas' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Buscar' })).toBeInTheDocument();
    expect(screen.getByText('Mostrar')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Status' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Filtros' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  // feliz
  it('opens the hidden filters on the button', async () => {
    renderFilters();

    await userEvent.click(screen.getByRole('button', { name: 'Filtros' }));

    expect(screen.getByRole('textbox', { name: 'Status' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Filtros' })).toHaveAttribute('aria-pressed', 'true');
  });

  // feliz
  it('starts open and counts the hidden filters already in use', () => {
    renderFilters({ activeCount: 2, hasFilter: true });

    expect(screen.getByRole('button', { name: 'Filtros · 2' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Status' })).toBeInTheDocument();
  });

  // triste
  it('clears from the top row, and hides the clear button without a filter', async () => {
    const { onClear } = renderFilters({ hasFilter: true });

    await userEvent.click(screen.getByRole('button', { name: 'Limpar filtros' }));

    expect(onClear).toHaveBeenCalled();
  });

  // triste
  it('shows no clear button when nothing is filtered', () => {
    renderFilters();

    expect(screen.queryByRole('button', { name: 'Limpar filtros' })).not.toBeInTheDocument();
  });

  // triste
  /* Só a busca e um filtro: sem o que esconder, não há botão que abre um painel vazio. */
  it('offers no "Filtros" button when nothing is hidden, keeping the clear button', async () => {
    const onClear = vi.fn();
    render(
      <AzuosCollapsibleFilters
        data={{
          label: 'Filtros das tarefas',
          activeCount: 0,
          primary: <input aria-label="Buscar" />,
        }}
        state={{ hasFilter: true }}
        actions={{ onClear }}
      />,
    );

    expect(screen.queryByRole('button', { name: 'Filtros' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Limpar filtros/ }));

    expect(onClear).toHaveBeenCalledOnce();
  });

  // feliz
  /* A tela de dados: o resto dos filtros mora no painel flutuante, que entra na linha do botão. */
  it('puts the floating panel button in the top row, in place of the collapsing one', () => {
    render(
      <AzuosCollapsibleFilters
        data={{ label: 'Filtros das tarefas', activeCount: 0, primary: <input aria-label="Buscar" /> }}
        ui={{ panel: <button type="button">Filtros · 1</button> }}
        state={{ hasFilter: false }}
        actions={{ onClear: vi.fn() }}
      />,
    );

    expect(screen.getByRole('button', { name: 'Filtros · 1' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Filtros' })).not.toBeInTheDocument();
  });
});
