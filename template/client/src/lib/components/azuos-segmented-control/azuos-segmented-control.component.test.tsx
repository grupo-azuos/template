import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { AzuosSegmentedControl } from './azuos-segmented-control.component';

const options = [
  { value: 'all', label: 'Todas as empresas' },
  { value: 'concluded', label: 'Ano em dia' },
];

describe('AzuosSegmentedControl', () => {
  // feliz
  it('tells which option is on', () => {
    render(
      <AzuosSegmentedControl
        data={{ value: 'all', options }}
        ui={{ ariaLabel: 'Recorte' }}
        actions={{ onChange: vi.fn() }}
      />,
    );

    expect(screen.getByRole('group', { name: 'Recorte' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Todas as empresas' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Ano em dia' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('reports the chosen option', async () => {
    const onChange = vi.fn();
    render(
      <AzuosSegmentedControl
        data={{ value: 'all', options }}
        ui={{ ariaLabel: 'Recorte' }}
        actions={{ onChange }}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Ano em dia' }));

    expect(onChange).toHaveBeenCalledWith('concluded');
  });

  // triste
  it('does not report the option that is already on', async () => {
    const onChange = vi.fn();
    render(
      <AzuosSegmentedControl
        data={{ value: 'all', options }}
        ui={{ ariaLabel: 'Recorte' }}
        actions={{ onChange }}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Todas as empresas' }));

    expect(onChange).not.toHaveBeenCalled();
  });

  it('does not change when disabled', async () => {
    const onChange = vi.fn();
    render(
      <AzuosSegmentedControl
        data={{ value: 'all', options }}
        ui={{ ariaLabel: 'Recorte' }}
        state={{ isDisabled: true }}
        actions={{ onChange }}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Ano em dia' }));

    expect(onChange).not.toHaveBeenCalled();
  });

  // feliz
  /* A variante grande dos painéis: pílulas cheias, lado a lado, sem a bandeja cinza por trás. */
  it('draws the prominent variant with filled pills', () => {
    render(
      <AzuosSegmentedControl
        data={{ value: 'all', options }}
        ui={{ ariaLabel: 'Recorte', variant: 'prominent', className: 'mt-2' }}
        actions={{ onChange: vi.fn() }}
      />,
    );

    const group = screen.getByRole('group', { name: 'Recorte' });
    expect(group.className).toContain('bg-transparent');
    /* A classe de quem chama vai na raiz (o trilho e as setas), não só no trilho. */
    expect(group.parentElement?.className).toContain('mt-2');
    /* O fundo cheio do escolhido é o destaque que desliza, não o botão. */
    expect(screen.getByRole('button', { name: 'Todas as empresas' }).className).toContain(
      'text-primary-foreground',
    );
    expect(group.querySelector('[data-slot="sliding-indicator"]')?.className).toContain(
      'bg-primary',
    );
    expect(screen.getByRole('button', { name: 'Ano em dia' }).className).toContain('bg-primary/10');
  });

  // triste
  it('the highlight moves with the choice instead of each button painting itself', () => {
    const { rerender } = render(
      <AzuosSegmentedControl
        data={{ value: 'all', options }}
        ui={{ ariaLabel: 'Abas' }}
        actions={{ onChange: vi.fn() }}
      />,
    );
    const group = screen.getByRole('group', { name: 'Abas' });
    expect(group.querySelectorAll('[data-slot="sliding-indicator"]')).toHaveLength(1);

    rerender(
      <AzuosSegmentedControl
        data={{ value: options[1]!.value, options }}
        ui={{ ariaLabel: 'Abas' }}
        actions={{ onChange: vi.fn() }}
      />,
    );
    expect(group.querySelectorAll('[data-slot="sliding-indicator"]')).toHaveLength(1);
    expect(screen.getByRole('button', { name: options[1]!.label })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});

/* Com muitas opções, o trilho fica numa linha só e rola por dentro, com as setas de indicação. */
describe('AzuosSegmentedControl with many options', () => {
  const many = ['Preventiva', 'Corretiva', 'Preditiva', 'Instalação', 'Remoção', 'Inspeção'].map(
    (label) => ({ value: label.toLowerCase(), label }),
  );

  function overflow(track: HTMLElement, scrollLeft: number) {
    Object.defineProperty(track, 'clientWidth', { configurable: true, value: 200 });
    Object.defineProperty(track, 'scrollWidth', { configurable: true, value: 600 });
    track.scrollLeft = scrollLeft;
    track.scrollBy = vi.fn();
    track.scrollTo = vi.fn();
  }

  async function settle() {
    await act(async () => {
      window.dispatchEvent(new Event('resize'));
      await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
    });
  }

  // feliz
  it('keeps one line that scrolls inside, and shows the arrow of the side that has more', async () => {
    render(
      <AzuosSegmentedControl
        data={{ value: 'preventiva', options: many }}
        ui={{ ariaLabel: 'Tipo' }}
        actions={{ onChange: vi.fn() }}
      />,
    );
    const track = screen.getByRole('group', { name: 'Tipo' });
    overflow(track, 0);
    await settle();

    expect(track).toHaveClass('flex-nowrap', 'overflow-x-auto', 'scrollbar-none', 'rounded-full');
    expect(track.className).not.toContain('flex-wrap');
    for (const option of screen.getAllByRole('button', { pressed: false }))
      expect(option).toHaveClass('whitespace-nowrap', 'shrink-0');

    fireEvent.click(screen.getByRole('button', { name: 'Ver próximas opções' }));
    expect(track.scrollBy).toHaveBeenCalledWith(expect.objectContaining({ left: 160 }));
  });

  // triste
  /* Tudo cabe: não há o que indicar, e nenhuma seta aparece. */
  it('shows no arrow when every option fits', async () => {
    render(
      <AzuosSegmentedControl
        data={{ value: 'all', options }}
        ui={{ ariaLabel: 'Recorte' }}
        actions={{ onChange: vi.fn() }}
      />,
    );
    await settle();

    expect(document.querySelector('[data-slot="scroll-arrow"]')).toBeNull();
  });
});
