import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Trash2 } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';

import { AzuosActionMenu } from './azuos-action-menu.component';

const ITEMS = [
  { id: 'edit', label: 'Editar' },
  { id: 'delete', label: 'Excluir', icon: Trash2, isDestructive: true, separatorBefore: true },
];

describe('AzuosActionMenu', () => {
  // feliz
  it('tells the screen which action was chosen', async () => {
    const onSelect = vi.fn();
    render(<AzuosActionMenu data={{ label: 'Ações', items: ITEMS }} actions={{ onSelect }} />);

    await userEvent.click(screen.getByRole('button', { name: 'Ações' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Excluir' }));

    expect(onSelect).toHaveBeenCalledWith('delete');
  });

  // feliz
  it('shows only the three dots and keeps the label as the accessible name', () => {
    render(
      <AzuosActionMenu
        data={{ label: 'Ações da linha', items: ITEMS }}
        ui={{ isIconOnly: true }}
        actions={{ onSelect: vi.fn() }}
      />,
    );

    expect(screen.getByRole('button', { name: 'Ações da linha' })).not.toHaveTextContent(
      'Ações da linha',
    );
  });

  // triste
  it('does not open while disabled', async () => {
    render(
      <AzuosActionMenu
        data={{ label: 'Ações', items: ITEMS }}
        state={{ isDisabled: true }}
        actions={{ onSelect: vi.fn() }}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Ações' }));

    expect(screen.queryByRole('menuitem')).not.toBeInTheDocument();
  });

  // feliz
  it('offers a link item that navigates instead of calling the screen', async () => {
    const onSelect = vi.fn();
    render(
      <AzuosActionMenu
        data={{
          label: 'Ações',
          items: [
            ...ITEMS,
            { id: 'portal', label: 'Abrir no portal', href: '/portal/7', target: '_blank' },
          ],
        }}
        actions={{ onSelect }}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Ações' }));
    const link = await screen.findByRole('menuitem', { name: 'Abrir no portal' });

    expect(link.tagName).toBe('A');
    expect(link).toHaveAttribute('href', '/portal/7');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  // triste
  it('keeps a disabled item from being chosen', async () => {
    const onSelect = vi.fn();
    render(
      <AzuosActionMenu
        data={{ label: 'Ações', items: [{ id: 'done', label: 'Concluir', isDisabled: true }] }}
        actions={{ onSelect }}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Ações' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Concluir' }));

    expect(onSelect).not.toHaveBeenCalled();
  });

  /* A linha da tabela abre o registro no clique: o clique no menu não pode chegar a ela. */
  // triste
  it('does not let the click reach the clickable row underneath', async () => {
    const onRow = vi.fn();
    const onSelect = vi.fn();
    render(
      <div onClick={onRow}>
        <AzuosActionMenu
          data={{ label: 'Ações da linha', items: ITEMS }}
          ui={{ isIconOnly: true }}
          actions={{ onSelect }}
        />
      </div>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Ações da linha' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Editar' }));

    expect(onSelect).toHaveBeenCalledWith('edit');
    expect(onRow).not.toHaveBeenCalled();
  });

  // feliz
  it('centres the three dots in a square that does not shrink', () => {
    render(
      <AzuosActionMenu
        data={{ label: 'Ações da linha', items: ITEMS }}
        ui={{ isIconOnly: true }}
        actions={{ onSelect: vi.fn() }}
      />,
    );

    expect(screen.getByRole('button', { name: 'Ações da linha' })).toHaveClass(
      'inline-flex',
      'items-center',
      'justify-center',
      'shrink-0',
      'control-icon-sm',
    );
  });
});
