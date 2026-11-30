import { render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { availableHeightOf, useFillAvailableHeight } from './use-fill-available-height';

function Probe({ isEnabled = true }: { isEnabled?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const height = useFillAvailableHeight(ref, { minHeight: 200, isEnabled });

  return (
    <main style={{ overflowY: 'auto', paddingBottom: '24px' }} data-testid="main">
      <div ref={ref} data-testid="board">
        {height === null ? 'none' : String(height)}
      </div>
    </main>
  );
}

describe('useFillAvailableHeight', () => {
  afterEach(() => vi.restoreAllMocks());

  // feliz
  it('fills down to the end of the scrolling area, minus its bottom padding', () => {
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(900);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      return { top: this.dataset.testid === 'board' ? 180 : 60 } as DOMRect;
    });
    render(<Probe />);

    /* 900 de área - (180 - 60) de topo - 24 de respiro embaixo. */
    expect(screen.getByTestId('board')).toHaveTextContent('756');
  });

  // triste
  it('never goes below the floor, and gives nothing back when turned off', () => {
    const element = document.createElement('div');
    document.body.append(element);
    vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({ top: 2000 } as DOMRect);

    expect(availableHeightOf(element, null, 320)).toBe(320);

    render(<Probe isEnabled={false} />);
    expect(screen.getByTestId('board')).toHaveTextContent('none');
  });
});
