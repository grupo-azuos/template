import { SlidersHorizontal, X } from 'lucide-react';
import { type ReactNode, useRef, useState } from 'react';

import { cn } from '../../utils/cn.util';
import { AzuosActionButton } from '../azuos-action-button/azuos-action-button.component';
import { Popover, PopoverAnchor, PopoverContent } from '../ui/popover';

/**
 * O PAINEL "TODOS OS FILTROS" DA TELA DE DADOS — o botão "Filtros" da barra e o que ele abre.
 *
 * A barra mostra só a busca e o filtro em destaque (o mais usado da tela). TODOS os outros filtros
 * moram aqui, num painel que flutua embaixo do botão, em DUAS COLUNAS, cada um com o nome em cima
 * (`AzuosFilterField`) e o seletor do projeto (`AzuosSelectField`, `AzuosComboboxField`, pessoa no
 * `AzuosPersonPickerField` — nunca `<select>` nativo); escolha de dois lados (Ocultar/Mostrar
 * arquivadas) no `AzuosSegmentedControl`.
 *
 * O botão diz QUANTOS filtros do painel estão valendo ("Filtros · 2"): filtro aplicado e fora de
 * vista precisa de um sinal à vista, senão a lista parece "faltando coisa". Não há selos removíveis
 * embaixo da barra — a contagem fica no botão e o "Limpar tudo" no topo do painel.
 *
 * Aberto ou fechado é estado só de TELA, e por isso mora aqui. Os campos chegam por `children`.
 */
export type AzuosFilterPanelProps = {
  data: {
    /** Quantos filtros do painel saíram do padrão — o número no botão. */
    activeCount: number;
    /** O título do painel. @default 'Todos os filtros' */
    title?: string;
  };
  ui?: { className?: string };
  /** O "Limpar tudo": devolve os filtros do painel ao padrão. */
  actions: { onClear: () => void };
  children: ReactNode;
};

export function AzuosFilterPanel({ data, ui, actions, children }: AzuosFilterPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const title = data.title ?? 'Todos os filtros';

  /* O botão é o `AzuosActionButton` (o de todo o sistema), que não repassa props de gatilho: ele
     abre e fecha pelo clique, e o painel se ancora em volta dele. O clique NO BOTÃO não conta como
     "clique fora" — senão o painel fechava no apertar e reabria no soltar. */
  const anchorRef = useRef<HTMLSpanElement>(null);

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverAnchor asChild>
        <span ref={anchorRef} className={cn('inline-flex shrink-0', ui?.className)}>
          <AzuosActionButton
            data={{ label: data.activeCount > 0 ? `Filtros · ${data.activeCount}` : 'Filtros' }}
            ui={{
              variant: 'secondary',
              size: 'lg',
              icon: SlidersHorizontal,
              className: cn((isOpen || data.activeCount > 0) && 'bg-primary-soft text-primary'),
            }}
            state={{ isPressed: isOpen }}
            actions={{ onClick: () => setIsOpen((open) => !open) }}
          />
        </span>
      </PopoverAnchor>
      {/* Centralizado embaixo do botão (regra dos menus), na largura de duas colunas e nunca além
          da tela no celular, onde as colunas viram uma. */}
      <PopoverContent
        align="center"
        aria-label={title}
        className="rounded-dialog w-[min(40rem,calc(100vw-2rem))] p-5 shadow-xl"
        onInteractOutside={(event) => {
          if (anchorRef.current?.contains(event.target as Node)) event.preventDefault();
        }}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-foreground text-base font-semibold">{title}</h2>
          <AzuosActionButton
            data={{ label: 'Limpar tudo' }}
            ui={{ variant: 'ghost', size: 'sm', icon: X }}
            state={{ isDisabled: data.activeCount === 0 }}
            actions={{ onClick: actions.onClear }}
          />
        </div>
        <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">{children}</div>
      </PopoverContent>
    </Popover>
  );
}
