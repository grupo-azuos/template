import { render, screen } from '@testing-library/react';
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
    expect(group.className).toContain('mt-2');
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

/* Num diálogo estreito, com muitas opções, nada vaza nem fica escondido numa rolagem de lado. */
describe('AzuosSegmentedControl with many options', () => {
  const many = ['Preventiva', 'Corretiva', 'Preditiva', 'Instalação', 'Remoção', 'Inspeção'].map(
    (label) => ({ value: label.toLowerCase(), label }),
  );

  // feliz
  it('wraps the options inside the track instead of scrolling sideways', () => {
    render(
      <AzuosSegmentedControl
        data={{ value: 'preventiva', options: many }}
        ui={{ ariaLabel: 'Tipo' }}
        actions={{ onChange: vi.fn() }}
      />,
    );
    const track = screen.getByRole('group', { name: 'Tipo' });

    expect(track).toHaveClass('flex-wrap', 'max-w-full', 'rounded-surface');
    expect(track.className).not.toContain('overflow-x-auto');
    expect(screen.getAllByRole('button')).toHaveLength(6);
  });

  // triste
  /* Um nome que sozinho não cabe na linha quebra dentro da opção, em vez de passar da borda. */
  it('lets a label longer than the line break inside its option', () => {
    render(
      <AzuosSegmentedControl
        data={{
          value: 'a',
          options: [
            { value: 'a', label: 'Manutenção corretiva emergencial fora do horário comercial' },
          ],
        }}
        ui={{ ariaLabel: 'Tipo' }}
        actions={{ onChange: vi.fn() }}
      />,
    );
    const option = screen.getByRole('button');

    expect(option).toHaveClass('max-w-full', 'break-words');
    expect(option.className).not.toContain('whitespace-nowrap');
  });
});
