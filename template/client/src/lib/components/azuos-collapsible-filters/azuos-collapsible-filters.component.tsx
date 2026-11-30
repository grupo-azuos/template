import { SlidersHorizontal } from 'lucide-react';
import { type ReactNode, useState } from 'react';

import { cn } from '../../utils/cn.util';
import { AzuosActionButton } from '../azuos-action-button/azuos-action-button.component';
import { AzuosClearFiltersButton } from '../azuos-clear-filters-button/azuos-clear-filters-button.component';

/**
 * O CARTÃO DE FILTROS DO GRUPO — o de Empresas do paralegal, para toda tela com filtro.
 *
 * Fechado, mostra só o que se usa sempre (`primary`: a busca e o responsável) e o botão
 * "Filtros", com quantos dos escondidos estão valendo. Embaixo, sempre à vista, a faixa do que
 * MOSTRA (`toggles`: de quem, em uso ou arquivadas). O resto (`children`) abre e fecha pelo botão.
 *
 * O "Limpar filtros" fica na linha de cima, e não dentro do que abre: filtro valendo sem como
 * desfazer à vista é a pessoa abrindo o cartão só para limpar.
 *
 * Aberto ou fechado é estado só de TELA, e por isso mora aqui. Nasce aberto quando já há filtro
 * escondido valendo: filtro aplicado e fora de vista é lista "faltando coisa" sem explicação.
 *
 * NA TELA DE DADOS (skill `ui-standards`, "Tela de dados"), o resto dos filtros não abre embaixo:
 * ele mora no painel "Todos os filtros" (`AzuosFilterPanel`), que entra por `ui.panel` na linha
 * do botão — a barra fica com a busca, o filtro em destaque e o botão "Filtros".
 */
export type AzuosCollapsibleFiltersProps = {
  data: {
    /** O nome do cartão para o leitor de tela: "Filtros das tarefas". */
    label: string;
    /** Quantos dos filtros escondidos estão valendo — o número no botão. */
    activeCount: number;
    /** O que fica sempre à vista, na linha do botão. */
    primary: ReactNode;
    /** A faixa de baixo, também sempre à vista (de quem, em uso ou arquivadas). */
    toggles?: ReactNode;
  };
  /**
   * `panel`: o botão "Filtros" que abre o painel flutuante (`AzuosFilterPanel`), no lugar do que
   * abre embaixo. Com ele, não passe `children`.
   */
  ui?: { className?: string; panel?: ReactNode };
  state: { hasFilter: boolean };
  actions: { onClear: () => void };
  /**
   * Os filtros que abrem e fecham. Sem eles (a tela tem só a busca e um filtro), não há botão
   * "Filtros": um botão que abre um painel vazio é promessa quebrada.
   */
  children?: ReactNode;
};

export function AzuosCollapsibleFilters({
  data,
  ui,
  state,
  actions,
  children,
}: AzuosCollapsibleFiltersProps) {
  const [isOpen, setIsOpen] = useState(data.activeCount > 0);
  const hasMore = Boolean(children);

  return (
    <section
      aria-label={data.label}
      className={cn('rounded-surface bg-card shadow-card', ui?.className)}
    >
      {/* `items-end`: os campos de cima têm rótulo, e o botão desce até a linha deles. */}
      <div className="flex flex-col gap-3 p-4 md:flex-row md:items-end">
        {/* Uma coluna igual por campo, quantos a tela tiver (a busca sozinha, ou com a pessoa). */}
        <div className="grid min-w-0 flex-1 items-end gap-3 md:auto-cols-fr md:grid-flow-col">
          {data.primary}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {hasMore ? (
            <AzuosActionButton
              data={{ label: data.activeCount > 0 ? `Filtros · ${data.activeCount}` : 'Filtros' }}
              ui={{
                variant: 'secondary',
                size: 'lg',
                icon: SlidersHorizontal,
                className: cn('shrink-0', isOpen && 'bg-primary-soft text-primary'),
              }}
              state={{ isPressed: isOpen }}
              actions={{ onClick: () => setIsOpen((open) => !open) }}
            />
          ) : null}
          {ui?.panel}
          <AzuosClearFiltersButton state={state} actions={{ onClear: actions.onClear }} />
        </div>
      </div>

      {hasMore ? <MoreFilters state={{ isOpen }}>{children}</MoreFilters> : null}

      {data.toggles ? (
        <div className="border-border flex flex-wrap items-center gap-3 border-t px-4 py-3">
          {data.toggles}
        </div>
      ) : null}
    </section>
  );
}

/**
 * ABRE E FECHA DESLIZANDO: a linha da grade vai de 0 à altura do conteúdo (`0fr` → `1fr`), sem
 * medir nada em JavaScript. Fechado, o conteúdo continua montado mas fora do alcance (`inert`,
 * `aria-hidden`): o Tab não cai num campo invisível. Quem pediu menos movimento ao sistema vê a
 * troca na hora.
 */
function MoreFilters({ state, children }: { state: { isOpen: boolean }; children: ReactNode }) {
  const { isOpen } = state;

  return (
    <div
      aria-hidden={!isOpen}
      inert={!isOpen}
      data-state={isOpen ? 'open' : 'closed'}
      className={cn(
        'grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none',
        isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
      )}
    >
      <div className="min-h-0 overflow-hidden">
        <div className="border-border border-t p-4">{children}</div>
      </div>
    </div>
  );
}
