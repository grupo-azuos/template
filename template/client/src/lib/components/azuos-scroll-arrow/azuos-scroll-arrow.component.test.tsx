import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { AzuosScrollArrow } from './azuos-scroll-arrow.component';

describe('AzuosScrollArrow', () => {
  // feliz
  it('shows the arrow when there is more on that side, and moves on click', () => {
    const onClick = vi.fn();
    render(
      <AzuosScrollArrow
        data={{ label: 'Ver próximas opções' }}
        ui={{ direction: 'next' }}
        state={{ isShown: true }}
        actions={{ onClick }}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Ver próximas opções' }));

    expect(onClick).toHaveBeenCalledOnce();
  });

  // triste
  /* Sem mais nada daquele lado, a seta fica no lugar (a fileira não pula), mas some para o
     teclado e para o leitor de tela. */
  it('keeps its place but leaves the tab order and the screen reader when hidden', () => {
    render(
      <AzuosScrollArrow
        data={{ label: 'Ver opções anteriores' }}
        ui={{ direction: 'previous' }}
        state={{ isShown: false }}
        actions={{ onClick: vi.fn() }}
      />,
    );
    const arrow = document.querySelector('[data-slot="scroll-arrow"]');

    expect(arrow).toBeDisabled();
    expect(arrow).toHaveAttribute('aria-hidden', 'true');
    expect(arrow).toHaveAttribute('tabindex', '-1');
    expect(arrow).toHaveClass('opacity-0', 'control-icon-sm');
  });
});
