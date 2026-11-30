import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Clock, FileQuestion } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';

import { AzuosIndicatorChips, type AzuosIndicatorChip } from './azuos-indicator-chips.component';

const ITEMS: AzuosIndicatorChip[] = [
  { key: 'stale', label: 'Paradas há 30 dias', count: 3, tone: 'red', icon: Clock },
  { key: 'no-description', label: 'Sem descrição', count: 1250, tone: 'yellow', icon: FileQuestion },
];

function renderChips(options: { selectedKeys?: string[]; isLoading?: boolean } = {}) {
  const onToggle = vi.fn();
  render(
    <AzuosIndicatorChips
      data={{ items: ITEMS, selectedKeys: options.selectedKeys ?? [] }}
      state={{ isLoading: options.isLoading }}
      actions={{ onToggle }}
    />,
  );

  return { onToggle };
}

describe('AzuosIndicatorChips', () => {
  // feliz
  it('shows each indicator with its count under the "Outros indicadores" line', () => {
    renderChips();

    expect(screen.getByRole('region', { name: 'Outros indicadores' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Paradas há 30 dias 3: filtrar a lista' }),
    ).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText('1.250')).toBeInTheDocument();
  });

  // feliz
  it('tells which indicator was clicked', async () => {
    const { onToggle } = renderChips();

    await userEvent.click(screen.getByRole('button', { name: /Sem descrição/ }));

    expect(onToggle).toHaveBeenCalledWith('no-description');
  });

  // feliz
  it('marks the selected indicator and says the next click removes it', () => {
    renderChips({ selectedKeys: ['stale'] });

    expect(
      screen.getByRole('button', { name: 'Paradas há 30 dias 3: tirar o filtro' }),
    ).toHaveAttribute('aria-pressed', 'true');
  });

  // triste
  it('does not react while the counts are loading', async () => {
    const { onToggle } = renderChips({ isLoading: true });
    const chip = screen.getByRole('button', { name: /Sem descrição/ });

    expect(chip).toBeDisabled();
    await userEvent.click(chip);
    expect(onToggle).not.toHaveBeenCalled();
  });

  // triste
  it('renders nothing without indicators', () => {
    const { container } = render(
      <AzuosIndicatorChips data={{ items: [], selectedKeys: [] }} actions={{ onToggle: vi.fn() }} />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});
