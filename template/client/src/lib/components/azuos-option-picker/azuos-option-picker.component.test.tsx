import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Siren } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';

import { AzuosOptionPicker } from './azuos-option-picker.component';

const STATUS = [
  { value: 'todo', label: 'A fazer', tone: 'neutral' as const },
  { value: 'in_progress', label: 'Em andamento', tone: 'info' as const },
  { value: 'done', label: 'Concluída', tone: 'success' as const },
];

const MANY = Array.from({ length: 10 }, (_, index) => ({
  value: 'dept-' + index,
  label: 'Departamento ' + (index + 1),
}));

describe('AzuosOptionPicker with few options', () => {
  // feliz
  it('draws a pill per option, so the person compares without opening anything', () => {
    render(
      <AzuosOptionPicker
        data={{ value: 'todo', options: STATUS }}
        ui={{ ariaLabel: 'Situação' }}
        actions={{ onChange: vi.fn() }}
      />,
    );

    expect(screen.getByRole('group', { name: 'Situação' })).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(3);
  });

  it('marks the chosen pill as pressed, not only coloured', () => {
    render(
      <AzuosOptionPicker
        data={{ value: 'done', options: STATUS }}
        ui={{ ariaLabel: 'Situação' }}
        actions={{ onChange: vi.fn() }}
      />,
    );

    expect(screen.getByRole('button', { name: 'Concluída' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('prefixes the "all" option, which stands for the empty value', async () => {
    const onChange = vi.fn();
    render(
      <AzuosOptionPicker
        data={{ value: 'todo', options: STATUS }}
        ui={{ ariaLabel: 'Situação', allLabel: 'Todas' }}
        actions={{ onChange }}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Todas' }));

    expect(onChange).toHaveBeenCalledWith('');
  });

  // triste
  it('does not report a change while disabled', async () => {
    const onChange = vi.fn();
    render(
      <AzuosOptionPicker
        data={{ value: 'todo', options: STATUS }}
        ui={{ ariaLabel: 'Situação' }}
        state={{ isDisabled: true }}
        actions={{ onChange }}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Concluída' }));

    expect(onChange).not.toHaveBeenCalled();
  });

  /* Um valor que não está na lista chega de uma URL colada ou de um filtro salvo antigo. */
  it('marks nothing when the value is not among the options', () => {
    render(
      <AzuosOptionPicker
        data={{ value: 'archived', options: STATUS }}
        ui={{ ariaLabel: 'Situação' }}
        actions={{ onChange: vi.fn() }}
      />,
    );

    for (const button of screen.getAllByRole('button')) {
      expect(button).toHaveAttribute('aria-pressed', 'false');
    }
  });
});

describe('AzuosOptionPicker with many options', () => {
  // feliz
  /* Acima do limite, pastilha lado a lado viraria uma parede de botões: vira a lista com busca. */
  it('becomes a single button that opens a list', () => {
    render(
      <AzuosOptionPicker
        data={{ value: 'dept-0', options: MANY }}
        ui={{ ariaLabel: 'Departamento' }}
        actions={{ onChange: vi.fn() }}
      />,
    );

    expect(screen.queryByRole('group')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Departamento/ })).toBeInTheDocument();
  });

  it('filters the list by what was typed', async () => {
    render(
      <AzuosOptionPicker
        data={{ value: 'dept-0', options: MANY }}
        ui={{ ariaLabel: 'Departamento' }}
        actions={{ onChange: vi.fn() }}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: /Departamento/ }));
    await userEvent.type(screen.getByLabelText('Buscar nas opções'), '10');

    expect(screen.getByRole('button', { name: 'Departamento 10' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Departamento 3' })).not.toBeInTheDocument();
  });

  it('reports the option that was picked', async () => {
    const onChange = vi.fn();
    render(
      <AzuosOptionPicker
        data={{ value: 'dept-0', options: MANY }}
        ui={{ ariaLabel: 'Departamento' }}
        actions={{ onChange }}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: /Departamento/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Departamento 4' }));

    expect(onChange).toHaveBeenCalledWith('dept-3');
  });

  // triste
  /* Busca sem resultado tem de dizer isso: uma lista vazia e silenciosa parece defeito. */
  it('says nothing was found instead of showing an empty list', async () => {
    render(
      <AzuosOptionPicker
        data={{ value: 'dept-0', options: MANY }}
        ui={{ ariaLabel: 'Departamento' }}
        actions={{ onChange: vi.fn() }}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: /Departamento/ }));
    await userEvent.type(screen.getByLabelText('Buscar nas opções'), 'jurídico');

    expect(screen.getByText('Nada encontrado.')).toBeInTheDocument();
  });
});

describe('AzuosOptionPicker icons', () => {
  // feliz
  /* O ícone vence o pontinho de tom: uma opção com os dois mostra só o ícone. */
  it('draws the icon of an option in the list, instead of the tone dot', async () => {
    const withIcon = [
      { value: 'alert', label: 'Alerta', icon: Siren, tone: 'danger' as const },
      ...MANY,
    ];
    render(
      <AzuosOptionPicker
        data={{ value: 'alert', options: withIcon }}
        ui={{ ariaLabel: 'Departamento' }}
        actions={{ onChange: vi.fn() }}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: /Departamento/ }));

    const option = screen.getByRole('button', { name: 'Alerta' });
    expect(option.querySelector('svg')).not.toBeNull();
  });
});

describe('AzuosOptionPicker with people', () => {
  const PEOPLE = Array.from({ length: 8 }, (_, index) => ({
    value: `p${index}`,
    label: `Pessoa ${index} Teste`,
    personName: `Pessoa ${index} Teste`,
  }));

  // feliz
  it('shows the initials of each person, in the button and in the list', async () => {
    render(
      <AzuosOptionPicker
        data={{ value: 'p1', options: PEOPLE }}
        ui={{ ariaLabel: 'Responsável' }}
        actions={{ onChange: vi.fn() }}
      />,
    );

    const trigger = screen.getByRole('button', { name: /Responsável/ });
    expect(trigger).toHaveTextContent('P1');

    await userEvent.click(trigger);

    expect(screen.getByRole('button', { name: 'Pessoa 2 Teste' })).toHaveTextContent('P2');
  });

  // triste
  it('draws no avatar when the options are not people', () => {
    render(
      <AzuosOptionPicker
        data={{ value: 'todo', options: STATUS }}
        ui={{ ariaLabel: 'Situação' }}
        actions={{ onChange: vi.fn() }}
      />,
    );

    expect(document.querySelector('[data-slot="avatar"]')).toBeNull();
  });
});

/* Num diálogo estreito as pastilhas ficam numa linha só: o trilho rola por dentro, com setas. */
describe('AzuosOptionPicker in a narrow place', () => {
  const SIX = MANY.slice(0, 6);

  // feliz
  it('keeps the pills on one line that scrolls inside, with the arrow of the side that has more', async () => {
    render(
      <AzuosOptionPicker
        data={{ value: 'dept-0', options: SIX }}
        ui={{ ariaLabel: 'Departamento' }}
        actions={{ onChange: vi.fn() }}
      />,
    );
    const track = screen.getByRole('group', { name: 'Departamento' });
    Object.defineProperty(track, 'clientWidth', { configurable: true, value: 200 });
    Object.defineProperty(track, 'scrollWidth', { configurable: true, value: 700 });
    await act(async () => {
      window.dispatchEvent(new Event('resize'));
      await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
    });

    expect(track).toHaveClass('flex-nowrap', 'overflow-x-auto', 'scrollbar-none', 'rounded-full');
    expect(track.className).not.toContain('flex-wrap');
    expect(screen.getByRole('button', { name: 'Departamento 2' })).toHaveClass('shrink-0');
    expect(screen.getByRole('button', { name: 'Ver próximas opções' })).toBeEnabled();
  });

  // triste
  /* No formulário as três pastilhas dividem a linha e o nome comprido corta com "…", sem vazar. */
  it('cuts a long pill label in the form instead of widening the field', () => {
    render(
      <AzuosOptionPicker
        data={{
          value: 'a',
          options: [
            { value: 'a', label: 'Manutenção corretiva emergencial fora do horário' },
            { value: 'b', label: 'Preventiva' },
          ],
        }}
        ui={{ ariaLabel: 'Tipo', fullWidth: true }}
        actions={{ onChange: vi.fn() }}
      />,
    );

    expect(screen.getByRole('group', { name: 'Tipo' })).toHaveClass('w-full', 'max-w-full');
    expect(screen.getByText('Manutenção corretiva emergencial fora do horário')).toHaveClass(
      'min-w-0',
      'truncate',
    );
    expect(document.querySelector('[data-slot="scroll-arrow"]')).toBeNull();
  });
});
