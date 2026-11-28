import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  AzuosTimeField,
  type AzuosTimeFieldProps,
  isTime,
  maskTimeInput,
  minutesWith,
  partsOf,
} from './azuos-time-field.component';

function renderField(value = '', state?: AzuosTimeFieldProps['state']) {
  const actions = { onChange: vi.fn() };
  render(
    <AzuosTimeField
      data={{ label: 'Hora', name: 'time', value, isRequired: true }}
      state={state}
      actions={actions}
    />,
  );

  return actions;
}

function input() {
  return screen.getByRole('textbox', { name: /Hora/ });
}

/* O Popover é do Radix: `fireEvent.click` abre; o `userEvent` trava no jsdom. */
function open() {
  fireEvent.click(screen.getByRole('button', { name: 'Escolher Hora na lista' }));
}

describe('AzuosTimeField', () => {
  // feliz
  it('types the time with the colon put by the mask', () => {
    const actions = renderField();

    fireEvent.change(input(), { target: { value: '1430' } });

    expect(input()).toHaveValue('14:30');
    expect(actions.onChange).toHaveBeenCalledWith('14:30');
  });

  // feliz
  it('opens the hours and minutes side by side, in 24 hours, from the clock button', () => {
    const actions = renderField('14:30');
    open();

    const hours = screen.getByRole('group', { name: 'Hora' });
    expect(within(hours).getAllByRole('button')).toHaveLength(24);
    expect(within(hours).getByRole('button', { name: '14' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    fireEvent.click(within(hours).getByRole('button', { name: '09' }));
    fireEvent.click(
      within(screen.getByRole('group', { name: 'Minuto' })).getByRole('button', { name: '45' }),
    );

    expect(actions.onChange).toHaveBeenNthCalledWith(1, '09:30');
    expect(actions.onChange).toHaveBeenNthCalledWith(2, '14:45');
  });

  // feliz
  it('lets an optional time be erased, telling the form it is empty', () => {
    const actions = { onChange: vi.fn() };
    render(
      <AzuosTimeField
        data={{ label: 'Hora', name: 'time', value: '20:00' }}
        ui={{ isClearable: true }}
        actions={actions}
      />,
    );

    fireEvent.change(input(), { target: { value: '' } });

    expect(actions.onChange).toHaveBeenCalledWith('');
  });

  // triste
  it('does not tell an empty time when the field is not clearable', () => {
    const actions = renderField('20:00');

    fireEvent.change(input(), { target: { value: '' } });

    expect(actions.onChange).not.toHaveBeenCalled();
  });

  // triste
  it('keeps a wrong typed time in the field and says what is wrong when leaving', () => {
    const actions = renderField();
    fireEvent.change(input(), { target: { value: '2575' } });
    fireEvent.blur(input());

    expect(input()).toHaveValue('25:75');
    expect(screen.getByRole('alert')).toHaveTextContent('Hora inválida');
    expect(actions.onChange).not.toHaveBeenCalled();
  });

  // triste
  it('starts an empty field at the round hour, and shows the outside error', () => {
    const actions = renderField('', { error: 'Informe a hora' });

    expect(screen.getByText('Informe a hora')).toBeInTheDocument();
    open();
    fireEvent.click(
      within(screen.getByRole('group', { name: 'Hora' })).getByRole('button', { name: '08' }),
    );

    expect(actions.onChange).toHaveBeenCalledWith('08:00');
  });
});

describe('time helpers', () => {
  // feliz
  it('masks, checks and splits a time, and lists the minutes five by five', () => {
    expect(maskTimeInput('9')).toBe('9');
    expect(maskTimeInput('0930x')).toBe('09:30');
    expect(isTime('23:59')).toBe(true);
    expect(partsOf('09:05')).toEqual(['09', '05']);
    expect(minutesWith('')).toHaveLength(12);
  });

  // triste
  it('refuses an impossible time, keeps an off-step minute and ignores a malformed one', () => {
    expect(isTime('24:00')).toBe(false);
    expect(minutesWith('37')).toContain('37');
    expect(partsOf('25:00')).toEqual(['', '']);
  });
});
