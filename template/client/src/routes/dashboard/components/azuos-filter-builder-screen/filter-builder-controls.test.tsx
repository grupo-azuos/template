import { render, screen } from '@testing-library/react';
import { type ValueEditorProps } from 'react-querybuilder';
import { describe, expect, it, vi } from 'vitest';

import { ValueControl } from './filter-builder-controls';

function dateProps(value: unknown, operator = '<') {
  const onChange = vi.fn();
  const props = {
    operator,
    value,
    handleOnChange: onChange,
    fieldData: { name: 'createdAt', label: 'Cadastrada em', inputType: 'date' },
  } as unknown as ValueEditorProps;

  return { props, onChange };
}

describe('the date of a condition', () => {
  // feliz
  /* A data é escolhida no seletor do projeto, e não no calendário nativo do navegador. */
  it('picks the date in the house date picker, showing the chosen day', () => {
    const { props } = dateProps('2026-11-05');
    const { container } = render(<ValueControl {...props} />);

    expect(container.querySelector('input[type="date"]')).toBeNull();
    expect(screen.getByRole('button', { name: /Data/ })).toHaveTextContent('5 de nov. de 2026');
  });

  // triste
  it('offers both ends for "between", empty until someone chooses', () => {
    const { props } = dateProps([], 'between');
    const { container } = render(<ValueControl {...props} />);

    expect(container.querySelector('input[type="date"]')).toBeNull();
    expect(screen.getByRole('button', { name: /De/ })).toHaveTextContent('De');
    expect(screen.getByRole('button', { name: /Até/ })).toHaveTextContent('Até');
  });
});
