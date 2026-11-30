import { Check, ChevronDown, Search, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { tv } from 'tailwind-variants';

import { useHorizontalShelf } from '../../hooks/use-horizontal-shelf/use-horizontal-shelf';
import { cn } from '../../utils/cn.util';
import { AzuosScrollArrow } from '../azuos-scroll-arrow/azuos-scroll-arrow.component';
import { AzuosPersonAvatar } from '../azuos-person-avatar/azuos-person-avatar.component';
import { type AzuosStatusBadgeTone } from '../azuos-status-badge/azuos-status-badge.component';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';

/**
 * Seletor dinâmico — substitui o `<select>` nativo em filtro e formulário.
 *
 * Com POUCAS opções, vira uma fileira de pastilhas: a pessoa compara e troca com um clique, sem
 * abrir nada. Com MUITAS, pastilha lado a lado viraria uma parede de botões — vira um botão que abre
 * um balão com busca.
 *
 * O tom (verde, vermelho...) é decidido por QUEM CHAMA — o mesmo cuidado do `AzuosStatusBadge`, para
 * a cor de uma situação nunca variar de tela para tela.
 */
/** `icon` é opcional: um desenho na frente do texto, para a opção não ser só uma palavra. */
export type AzuosOptionPickerOption = {
  value: string;
  label: string;
  tone?: AzuosStatusBadgeTone;
  icon?: LucideIcon;
  /** A pessoa da opção: quando existe, a foto (ou as iniciais) vem antes do rótulo. */
  personName?: string;
  /** A foto da pessoa. Sem ela, ficam as iniciais de `personName`. */
  avatarUrl?: string | null;
};

export type AzuosOptionPickerProps = {
  data: { value: string; options: AzuosOptionPickerOption[] };
  ui?: {
    ariaLabel?: string;
    className?: string;
    /** Prefixa uma opção "Todos os X", representando o valor `''`. Só faz sentido em filtro. */
    allLabel?: string;
    placeholder?: string;
    /**
     * Estica o controle até a largura do campo ao lado, como num formulário. A ALTURA não depende
     * disto: pastilha ou lista, filtro ou formulário, o controle tem sempre os 40px de todo campo
     * (`control-lg`) — a mesma do `AzuosTextField`, do `AzuosSelectField` e do `AzuosDatePicker`.
     */
    fullWidth?: boolean;
  };
  state?: { isDisabled?: boolean };
  actions: { onChange: (value: string) => void };
};

/**
 * Até quantas opções o controle é uma fileira de pastilhas; acima disso vira a lista que abre.
 *
 * Em FILTRO a barra tem a largura da tela e as pastilhas podem quebrar linha: seis ainda se leem de
 * relance. Em FORMULÁRIO (dentro de um diálogo) a largura é a de um campo, e pastilha só serve
 * enquanto cabe em UMA linha — com mais de três, elas quebram em duas ou três fileiras e o campo
 * passa a ocupar mais altura do que todos os outros juntos. Ali a lista escala para qualquer
 * quantidade, e ainda tem busca.
 */
const PILL_MAX_OPTIONS = { filter: 6, form: 3 } as const;

/**
 * O TRILHO das pastilhas.
 *
 * A altura de campo é a do trilho INTEIRO (40px, com a borda e o respiro dele), não a de cada
 * pastilha: com a pastilha em 32px o trilho somava 42px e ficava mais alto que o seletor ao lado.
 * SEMPRE NUMA LINHA SÓ, nunca quebra em duas nem vaza da borda (`max-w-full`). Em FILTRO, se as
 * pastilhas não cabem (um diálogo, o celular), o trilho ROLA POR DENTRO, sem barra à vista, com as
 * setas pequenas ao lado de indicação (só do lado que tem mais). Em FORMULÁRIO são no máximo três,
 * e elas dividem a linha, cortando o nome comprido com "…".
 */
const optionTrack = tv({
  base: 'bg-muted min-h-(--control-lg) max-w-full min-w-0 flex-nowrap items-stretch gap-1 rounded-full p-1',
  variants: {
    layout: {
      filter: 'inline-flex scrollbar-none overflow-x-auto overflow-y-hidden overscroll-x-contain',
      /* Deitadas lado a lado, cada pastilha cresce pelo tamanho do texto: a mais longa ganha mais
         espaço, em vez de três colunas iguais que cortavam a maior. */
      form: 'flex w-full',
    },
    /* O número de opções do formulário (até 3); as pastilhas dividem a linha pelo texto. */
    columns: { 1: '', 2: '', 3: '' },
  },
  defaultVariants: { layout: 'filter', columns: 3 },
});

/**
 * A PASTILHA, no segmentado do padrão Apple: pílula dentro do trilho em pílula, texto numa linha
 * só (cortado com "…" quando a coluna aperta, nunca quebrado em duas), e a ESCOLHIDA em branco por
 * cima do trilho, com sombra. A cor do status fica só no ícone ou na bolinha — pastilha cheia de
 * verde ou vermelho gritava mais que o resto do formulário.
 */
const optionPill = tv({
  base: 'inline-flex min-w-0 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium whitespace-nowrap transition-all disabled:cursor-not-allowed disabled:opacity-60',
  variants: {
    layout: {
      /* No filtro a pastilha não encolhe: o trilho rola, o nome nunca é cortado. */
      filter: 'shrink-0',
      /* Na grade a pastilha centra o texto na coluna e preenche o trilho, que tem os 40px. */
      form: 'flex-auto justify-center px-2.5',
    },
    isSelected: {
      true: 'bg-segment-selected text-foreground font-semibold shadow-xs',
      false: 'text-muted-foreground hover:bg-hover-veil hover:text-foreground',
    },
    tone: { neutral: '', info: '', success: '', warning: '', danger: '', brand: '' },
  },
  compoundVariants: [
    { isSelected: true, tone: 'info', class: '[&_svg]:text-info' },
    { isSelected: true, tone: 'success', class: '[&_svg]:text-success' },
    { isSelected: true, tone: 'warning', class: '[&_svg]:text-warning-ink' },
    { isSelected: true, tone: 'danger', class: '[&_svg]:text-destructive' },
    { isSelected: true, tone: 'brand', class: '[&_svg]:text-primary' },
  ],
  defaultVariants: { layout: 'filter', isSelected: false, tone: 'neutral' },
});

/** A bolinha do tom, ao lado do texto de uma opção que não está escolhida. */
const optionDot = tv({
  base: 'size-1.5 shrink-0 rounded-full',
  variants: {
    tone: {
      neutral: 'bg-muted-foreground',
      info: 'bg-info',
      success: 'bg-success',
      warning: 'bg-warning',
      danger: 'bg-destructive',
      brand: 'bg-primary',
    },
  },
  defaultVariants: { tone: 'neutral' },
});

/* Uma coluna por opção. Em formulário nunca passam de três — acima disso não há pastilhas. */
function resolveGridColumns(count: number): 1 | 2 | 3 {
  if (count <= 1) return 1;

  return count === 2 ? 2 : 3;
}

function resolveOptions(
  options: AzuosOptionPickerOption[],
  allLabel: string | undefined,
): AzuosOptionPickerOption[] {
  return allLabel ? [{ value: '', label: allLabel }, ...options] : options;
}

export function AzuosOptionPicker({ data, ui, state, actions }: AzuosOptionPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');

  const options = resolveOptions(data.options, ui?.allLabel);
  const layout = resolveLayout(ui);

  const select = (value: string) => {
    actions.onChange(value);
    setIsOpen(false);
    setQuery('');
  };

  if (options.length <= PILL_MAX_OPTIONS[layout]) {
    return (
      <PillTrack
        data={{ options, value: data.value }}
        ui={{ layout, ariaLabel: ui?.ariaLabel, className: ui?.className }}
        state={{ isDisabled: state?.isDisabled }}
        actions={{ onSelect: select }}
      />
    );
  }

  return (
    /* `modal`: dentro de um diálogo, sem isso a lista não rola (ver `AzuosComboboxField`). */
    <Popover open={isOpen} onOpenChange={setIsOpen} modal>
      <PickerTrigger
        data={{ options, value: data.value }}
        ui={ui}
        state={{ isDisabled: state?.isDisabled }}
      />

      {/* A LARGURA DO BALÃO É AMARRADA À DO BOTÃO, entre um piso e um teto. Com largura fixa, ele
          nascia estreito sob um botão largo (e as opções saíam cortadas) ou largo sob um botão
          estreito (e o balão parecia solto, fora do lugar). O teto impede que uma opção de nome
          comprido estique o balão pela tela — a opção é cortada, não a tela. */}
      <PopoverContent
        sideOffset={6}
        className="rounded-surface bg-popover ring-foreground/8 w-max max-w-[min(26rem,calc(100vw-2rem))] min-w-(--radix-popover-trigger-width) overflow-hidden border-transparent p-0 shadow-xl ring-1"
        align="center"
      >
        <OptionSearch data={{ query }} actions={{ onQueryChange: setQuery }} />
        <OptionList data={{ options, query, value: data.value }} actions={{ onSelect: select }} />
      </PopoverContent>
    </Popover>
  );
}

/** Em formulário a largura é a do campo; em filtro, a do próprio conteúdo. */
function resolveLayout(ui: AzuosOptionPickerProps['ui']): 'filter' | 'form' {
  return ui?.fullWidth ? 'form' : 'filter';
}

/**
 * O gatilho do modo LISTA. Tem os mesmos 40px do trilho de pastilhas e de todo campo: os dois modos
 * deste componente moram lado a lado numa barra de filtro e têm de alinhar.
 */
function PickerTrigger({
  data,
  ui,
  state,
}: {
  data: { options: AzuosOptionPickerOption[]; value: string };
  ui: AzuosOptionPickerProps['ui'];
  state: { isDisabled?: boolean };
}) {
  return (
    <PopoverTrigger
      disabled={state.isDisabled}
      aria-label={ui?.ariaLabel}
      className={cn(
        'control-lg',
        'rounded-control bg-muted text-foreground hover:bg-muted/40 inline-flex w-full min-w-40 cursor-pointer items-center justify-between gap-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60',
        ui?.fullWidth ? 'sm:w-full' : 'sm:w-auto sm:min-w-[180px]',
        ui?.className,
      )}
    >
      <SelectedLabel data={data} ui={{ placeholder: ui?.placeholder }} />
      <ChevronDown className="text-muted-foreground size-3.5 shrink-0" aria-hidden="true" />
    </PopoverTrigger>
  );
}

/**
 * O TRILHO de pastilhas — uma pastilha ativa "flutuando" dentro de uma tira com fundo próprio, em vez
 * de cada opção ser um botão bordado e solto. É o que faz ler como UM controle com vários estados, e
 * não uma fileira de botões separados.
 */
function PillTrack({
  data,
  ui,
  state,
  actions,
}: {
  data: { options: AzuosOptionPickerOption[]; value: string };
  ui: { layout: 'filter' | 'form'; ariaLabel?: string; className?: string };
  state: { isDisabled?: boolean };
  actions: { onSelect: (value: string) => void };
}) {
  /* A escolhida nasce à vista: o trilho rola até ela. */
  const { attach, canPrevious, canNext, onPrevious, onNext } = useHorizontalShelf({
    step: 'page',
    reveal: { selector: '[aria-pressed="true"]', key: data.value },
  });
  const isOverflowing = canPrevious || canNext;
  const track = (
    <div
      ref={attach}
      className={cn(
        optionTrack({ layout: ui.layout, columns: resolveGridColumns(data.options.length) }),
        ui.layout === 'form' && ui.className,
      )}
      role="group"
      aria-label={ui.ariaLabel}
    >
      {data.options.map((option) => (
        <OptionPill
          key={option.value || '__all__'}
          data={{ option }}
          ui={{ layout: ui.layout }}
          state={{ isSelected: option.value === data.value, isDisabled: state.isDisabled }}
          actions={{ onSelect: () => actions.onSelect(option.value) }}
        />
      ))}
    </div>
  );
  if (ui.layout === 'form') return track;

  return (
    <div
      data-slot="option-picker-row"
      className={cn('inline-flex max-w-full min-w-0 items-center gap-1', ui.className)}
    >
      {isOverflowing ? (
        <AzuosScrollArrow
          data={{ label: 'Ver opções anteriores' }}
          ui={{ direction: 'previous' }}
          state={{ isShown: canPrevious }}
          actions={{ onClick: onPrevious }}
        />
      ) : null}
      {track}
      {isOverflowing ? (
        <AzuosScrollArrow
          data={{ label: 'Ver próximas opções' }}
          ui={{ direction: 'next' }}
          state={{ isShown: canNext }}
          actions={{ onClick: onNext }}
        />
      ) : null}
    </div>
  );
}

/**
 * A bolinha do tom acompanha a opção escolhida: sem ela, ao virar lista a opção perderia a cor que
 * tinha como pastilha, e a mesma situação ficaria colorida num modo e cinza no outro.
 */
function SelectedLabel({
  data,
  ui,
}: {
  data: { options: AzuosOptionPickerOption[]; value: string };
  ui: { placeholder?: string };
}) {
  const selected = data.options.find((option) => option.value === data.value) ?? null;

  return (
    <span className="flex min-w-0 items-center gap-2">
      <OptionLead data={{ option: selected }} ui={{ iconClassName: 'text-muted-foreground' }} />
      <span className="truncate">{selected?.label ?? ui.placeholder ?? 'Selecione'}</span>
    </span>
  );
}

/**
 * O que vem antes do rótulo: a foto (ou as iniciais) quando a opção é uma PESSOA — a regra do grupo
 * para todo seletor de pessoa —, senão o ícone, senão a bolinha do tom. A foto fica `aria-hidden`
 * porque o nome já está escrito ao lado. `isToneHidden`: na pastilha escolhida o fundo já é o tom.
 */
function OptionLead({
  data,
  ui,
  state,
}: {
  data: { option: AzuosOptionPickerOption | null };
  ui?: { iconClassName?: string };
  state?: { isToneHidden?: boolean };
}) {
  const option = data.option;
  if (!option) return null;
  if (option.personName) {
    return (
      <span aria-hidden="true" className="flex shrink-0">
        <AzuosPersonAvatar
          name={option.personName}
          avatarUrl={option.avatarUrl}
          ui={{ size: 'sm' }}
        />
      </span>
    );
  }

  const Icon = option.icon;
  if (Icon)
    return <Icon className={cn('size-3.5 shrink-0', ui?.iconClassName)} aria-hidden="true" />;
  if (!option.tone || state?.isToneHidden) return null;

  return <span className={optionDot({ tone: option.tone })} aria-hidden="true" />;
}

function OptionPill({
  data,
  ui,
  state,
  actions,
}: {
  data: { option: AzuosOptionPickerOption };
  ui: { layout: 'filter' | 'form' };
  state: { isSelected: boolean; isDisabled?: boolean };
  actions: { onSelect: () => void };
}) {
  const { option } = data;

  return (
    <button
      type="button"
      disabled={state.isDisabled}
      aria-pressed={state.isSelected}
      onClick={actions.onSelect}
      className={optionPill({
        layout: ui.layout,
        isSelected: state.isSelected,
        tone: option.tone,
      })}
    >
      <OptionLead data={{ option }} />
      <span className="min-w-0 truncate">{option.label}</span>
    </button>
  );
}

function OptionSearch({
  data,
  actions,
}: {
  data: { query: string };
  actions: { onQueryChange: (query: string) => void };
}) {
  return (
    <div className="border-border/70 relative border-b p-2">
      <Search
        className="text-muted-foreground pointer-events-none absolute top-1/2 left-4 size-3.5 -translate-y-1/2"
        aria-hidden="true"
      />
      <input
        type="text"
        value={data.query}
        onChange={(event) => actions.onQueryChange(event.target.value)}
        placeholder="Buscar…"
        aria-label="Buscar nas opções"
        className={cn(
          /* A busca do balão é um controle como os outros: degrau `sm` da régua. */
          'control-sm rounded-control',
          'rounded-control bg-muted text-foreground w-full pr-2 pl-7 text-xs outline-none',
        )}
      />
    </div>
  );
}

function OptionList({
  data,
  actions,
}: {
  data: { options: AzuosOptionPickerOption[]; query: string; value: string };
  actions: { onSelect: (value: string) => void };
}) {
  const needle = data.query.trim().toLowerCase();
  const filtered = needle
    ? data.options.filter((option) => option.label.toLowerCase().includes(needle))
    : data.options;

  /* `overflow-x-hidden` ao lado do vertical: pelo CSS, pedir rolagem num eixo transforma o outro em
     `auto` sozinho, e uma opção de nome comprido daria barra de rolagem horizontal dentro do balão. */
  return (
    <div className="max-h-64 overflow-x-hidden overflow-y-auto p-1">
      {filtered.length === 0 ? (
        <p className="text-muted-foreground px-2.5 py-3 text-center text-xs">Nada encontrado.</p>
      ) : (
        filtered.map((option) => {
          const isSelected = option.value === data.value;

          return (
            <button
              key={option.value || '__all__'}
              type="button"
              onClick={() => actions.onSelect(option.value)}
              className={cn(
                /* Item de lista dentro de um balão é MIUDEZA, não controle: raio `chip`. */
                'rounded-chip flex w-full cursor-pointer items-center gap-2 px-2.5 py-1.5 text-left text-xs transition-colors',
                isSelected
                  ? 'bg-primary/10 text-primary font-semibold'
                  : 'text-foreground hover:bg-muted/60',
              )}
            >
              <OptionLead data={{ option }} />
              <span className="flex-1 truncate">{option.label}</span>
              {isSelected ? <Check className="size-3.5 shrink-0" aria-hidden="true" /> : null}
            </button>
          );
        })
      )}
    </div>
  );
}
