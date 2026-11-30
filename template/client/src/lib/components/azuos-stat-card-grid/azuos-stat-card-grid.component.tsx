import { Children, type ReactNode } from 'react';

import { cn } from '../../utils/cn.util';
import { AzuosCarousel } from '../azuos-carousel/azuos-carousel.component';

/**
 * A fileira de cartões do topo do painel.
 *
 * Existe como componente, e não como uma `className` repetida em cada tela, porque o número de
 * colunas é uma decisão de LEITURA, não de layout: quatro cartões por linha é o limite do que se
 * compara de relance, e acima disso a fileira vira uma lista que ninguém varre. Repetida à mão,
 * essa decisão se perde na primeira tela nova.
 *
 * Por isso, PASSOU DE QUATRO, a fileira vira faixa que desliza (`AzuosCarousel`): continua uma
 * linha só, com o resto a um arraste ou a uma seta — e não três linhas de cartões empurrando a
 * lista para baixo da dobra.
 */
export type AzuosStatCardGridProps = {
  /** `ariaLabel`: o nome da faixa para o leitor de tela, quando ela desliza. */
  ui?: { className?: string; ariaLabel?: string };
  children?: ReactNode;
};

export const STAT_CARD_GRID_MAX_COLUMNS = 4;

const SLIDE_BASIS = 'basis-1/2 lg:basis-1/4';

export function AzuosStatCardGrid({ ui, children }: AzuosStatCardGridProps) {
  if (Children.count(children) > STAT_CARD_GRID_MAX_COLUMNS) {
    return (
      <AzuosCarousel
        ui={{
          ariaLabel: ui?.ariaLabel ?? 'Cartões',
          itemClassName: SLIDE_BASIS,
          className: ui?.className,
        }}
      >
        {children}
      </AzuosCarousel>
    );
  }

  return (
    <div className={cn('grid gap-3 sm:grid-cols-2 lg:grid-cols-4', ui?.className)}>{children}</div>
  );
}
