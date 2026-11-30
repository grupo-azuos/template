import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { AzuosFilterPanel } from './azuos-filter-panel.component';

function renderPanel(activeCount = 0) {
  const onClear = vi.fn();
  render(
    <AzuosFilterPanel data={{ activeCount }} actions={{ onClear }}>
      <input aria-label="Situação" />
      <input aria-label="Alterada por" />
    </AzuosFilterPanel>,
  );

  return { onClear };
}

describe('AzuosFilterPanel', () => {
  // feliz
  it('opens "Todos os filtros" with the fields from the button', async () => {
    renderPanel();

    expect(screen.queryByRole('textbox', { name: 'Situação' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Filtros' }));

    expect(screen.getByRole('dialog', { name: 'Todos os filtros' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Situação' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Alterada por' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Filtros' })).toHaveAttribute('aria-pressed', 'true');
  });

  // feliz
  it('counts the active filters on the button and clears them all', async () => {
    const { onClear } = renderPanel(2);

    await userEvent.click(screen.getByRole('button', { name: 'Filtros · 2' }));
    await userEvent.click(screen.getByRole('button', { name: 'Limpar tudo' }));

    expect(onClear).toHaveBeenCalledTimes(1);
  });

  // feliz
  it('closes on a second click on the button', async () => {
    renderPanel();
    const button = screen.getByRole('button', { name: 'Filtros' });

    await userEvent.click(button);
    await userEvent.click(button);

    expect(screen.queryByRole('dialog', { name: 'Todos os filtros' })).not.toBeInTheDocument();
  });

  // triste
  it('offers no clearing when no filter of the panel is in use', async () => {
    const { onClear } = renderPanel(0);

    await userEvent.click(screen.getByRole('button', { name: 'Filtros' }));
    const clear = screen.getByRole('button', { name: 'Limpar tudo' });

    expect(clear).toBeDisabled();
    await userEvent.click(clear);
    expect(onClear).not.toHaveBeenCalled();
  });
});
