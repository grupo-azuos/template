import { CalendarX2, ChevronLeft, ChevronRight } from 'lucide-react';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';

import { isLightColor } from '../../utils/company-color.util';

import { cn } from '../../utils/cn.util';
import { AzuosActionButton } from '../azuos-action-button/azuos-action-button.component';
import {
  AzuosComboboxField,
  type AzuosComboboxFieldOption,
} from '../azuos-combobox-field/azuos-combobox-field.component';
import { AzuosSegmentedControl } from '../azuos-segmented-control/azuos-segmented-control.component';
import { AzuosTooltip } from '../azuos-tooltip/azuos-tooltip.component';
import {
  type AzuosCalendarView,
  CALENDAR_VIEWS,
  type CalendarEntry,
  canShift,
  clockOf,
  entriesOn,
  isInside,
  isSameMonthOf,
  longDayLabel,
  monthLabel,
  monthWeeks,
  placeTimed,
  shiftAnchor,
  titleOf,
  toDate,
  toDay,
  todayDate,
  toEntry,
  VIEW_LABELS,
  visibleHours,
  visibleRangeOf,
  weekDays,
  weekdayInitial,
  weekdayLabel,
  yearMonths,
} from './event-calendar.util';

/**
 * O CALENDÁRIO DA CASA — mês, semana, dia, lista e ano, no desenho da big-calendar (MIT) e com as
 * peças do projeto: a barra é o `AzuosSegmentedControl` e os botões da régua, a grade é a
 * superfície com a borda neutra, e a cor de cada evento é a EXATA que a pessoa escolheu. É o único
 * calendário de agenda do sistema. (Escolher uma data num formulário é outra coisa:
 * `AzuosDateField`.)
 *
 * A navegação (anterior, hoje, a visão) é estado do próprio calendário; a data e a visão de
 * `data`/`ui` são só as iniciais. Quem busca os dados do período à mostra é o view-model, avisado
 * por `onRangeChange` — também na abertura.
 *
 * Feriado é o fundo neutro do dia com o nome, e não se clica.
 */
export type AzuosCalendarEvent = {
  id: string;
  title: string;
  /** `aaaa-mm-dd` (o dia inteiro) ou `aaaa-mm-ddThh:mm` (com hora). */
  start: string;
  end?: string;
  /**
   * A cor do evento: a EXATA que a pessoa escolheu (`#rrggbb`, a cor do status) ou um token
   * (`var(--chart-1)`). Sem ela, o azul da marca.
   */
  color?: string;
  /** O texto sobre `color` quando ela é token (o hexadecimal já decide sozinho). */
  contrastColor?: string;
  kind?: 'event' | 'holiday';
};

export type AzuosCalendarRange = { view: AzuosCalendarView; from: string; to: string };

type Holiday = { date: string; name: string };

export type AzuosEventCalendarProps = {
  data: {
    events: readonly AzuosCalendarEvent[];
    /** Os feriados (nacionais e da UF escolhida): o fundo do dia, com o nome, sem clique. */
    holidays?: readonly Holiday[];
    /**
     * A UF dos feriados estaduais e as UFs para escolher. Com ela (e `onHolidayStateChange`), o
     * seletor "Feriados de" aparece na barra do calendário.
     */
    holidayState?: { value: string; options: AzuosComboboxFieldOption[] };
    /** O dia em que o calendário abre (`aaaa-mm-dd`). @default hoje */
    initialDate?: string;
    /** Fora deste período nada se navega nem se clica (a janela de um bloco do painel). */
    validRange?: { from: string; to: string };
  };
  ui: {
    /** O nome do calendário para o leitor de tela: "Calendário das tarefas". */
    ariaLabel: string;
    /** As visualizações oferecidas, na ordem dos botões. @default todas */
    views?: readonly AzuosCalendarView[];
    /** @default a primeira de `views` */
    initialView?: AzuosCalendarView;
    /** `auto` cresce com o conteúdo; `100%` ocupa a caixa (um bloco do painel). @default 'auto' */
    height?: 'auto' | '100%';
    className?: string;
  };
  state?: { isLoading?: boolean };
  actions?: {
    onEventClick?: (id: string) => void;
    onDateClick?: (day: string) => void;
    /** O período à mostra mudou (abriu, navegou ou trocou de visão): busque os dados dele. */
    onRangeChange?: (range: AzuosCalendarRange) => void;
    /** A pessoa escolheu outra UF para os feriados estaduais. */
    onHolidayStateChange?: (state: string) => void;
  };
};

type Entry = CalendarEntry<AzuosCalendarEvent>;

/** O que toda visão recebe: os eventos já lidos, os feriados por dia e o que fazer num clique. */
type ViewProps = {
  anchor: Date;
  entries: readonly Entry[];
  holidays: ReadonlyMap<string, string[]>;
  validRange?: { from: string; to: string };
  isFill: boolean;
  onEventClick?: (id: string) => void;
  onOpenDay: (day: string) => void;
  onOpenMonth: (month: Date) => void;
};

export function AzuosEventCalendar({ data, ui, state, actions }: AzuosEventCalendarProps) {
  const { views, view, setView, anchor, setAnchor, openDay, openMonth } = useCalendarNavigation(
    data,
    ui,
    actions,
  );
  const entries = useMemo(() => eventEntries(data.events), [data.events]);
  const holidays = useMemo(() => holidaysByDay(data), [data]);
  const isFill = ui.height === '100%';

  return (
    <section
      aria-label={ui.ariaLabel}
      aria-busy={state?.isLoading || undefined}
      className={cn(
        'rounded-surface bg-card shadow-card text-foreground relative flex min-w-0 flex-col overflow-hidden',
        isFill && 'h-full',
        ui.className,
      )}
    >
      {state?.isLoading ? <LoadingBadge /> : null}
      <CalendarToolbar
        view={view}
        views={views}
        anchor={anchor}
        validRange={data.validRange}
        holidayState={data.holidayState}
        onHolidayStateChange={actions?.onHolidayStateChange}
        onViewChange={setView}
        onAnchorChange={setAnchor}
      />
      <div className={cn('min-h-0', isFill && 'flex-1 overflow-auto')}>
        <CalendarBody
          view={view}
          anchor={anchor}
          entries={entries}
          holidays={holidays}
          validRange={data.validRange}
          isFill={isFill}
          onEventClick={actions?.onEventClick}
          onOpenDay={openDay}
          onOpenMonth={openMonth}
        />
      </div>
    </section>
  );
}

/**
 * A NAVEGAÇÃO — a visão e o dia de referência, que só começam no que a tela pediu. Abrir um dia
 * leva à visão de dia, e abrir um mês à de mês, quando a tela as oferece.
 */
function useCalendarNavigation(
  data: AzuosEventCalendarProps['data'],
  ui: AzuosEventCalendarProps['ui'],
  actions: AzuosEventCalendarProps['actions'],
) {
  const views = ui.views ?? CALENDAR_VIEWS;
  const [view, setView] = useState<AzuosCalendarView>(ui.initialView ?? views[0] ?? 'month');
  const [anchor, setAnchor] = useState(() => toDate(data.initialDate ?? toDay(todayDate())));
  useRangeReport(view, anchor, actions?.onRangeChange);

  const openDay = (day: string) => {
    actions?.onDateClick?.(day);
    if (!views.includes('day')) return;
    setAnchor(toDate(day));
    setView('day');
  };
  const openMonth = (month: Date) => {
    if (!views.includes('month')) return;
    setAnchor(month);
    setView('month');
  };

  return { views, view, setView, anchor, setAnchor, openDay, openMonth };
}

/**
 * Avisa o período à mostra sempre que ele muda — e na abertura, que é quando a tela busca o
 * primeiro lote. O aviso mora numa ref: a função nova de cada render não pode disparar uma busca.
 */
function useRangeReport(
  view: AzuosCalendarView,
  anchor: Date,
  onRangeChange: ((range: AzuosCalendarRange) => void) | undefined,
) {
  const report = useRef(onRangeChange);
  const day = toDay(anchor);

  useEffect(() => {
    report.current = onRangeChange;
  });
  useEffect(() => {
    report.current?.({ view, ...visibleRangeOf(view, toDate(day)) });
  }, [view, day]);
}

function eventEntries(events: readonly AzuosCalendarEvent[]): Entry[] {
  return events.filter((event) => event.kind !== 'holiday').map(toEntry);
}

/** Os feriados por dia — os de `holidays` e os eventos `kind: 'holiday'`, que é o mesmo dado. */
function holidaysByDay(data: AzuosEventCalendarProps['data']): Map<string, string[]> {
  const fromEvents = data.events
    .filter((event) => event.kind === 'holiday')
    .map((event) => ({ date: event.start.slice(0, 10), name: event.title }));
  const byDay = new Map<string, string[]>();

  for (const holiday of [...(data.holidays ?? []), ...fromEvents]) {
    const names = byDay.get(holiday.date) ?? [];
    if (!names.includes(holiday.name)) names.push(holiday.name);
    byDay.set(holiday.date, names);
  }

  return byDay;
}

type ToolbarProps = {
  view: AzuosCalendarView;
  views: readonly AzuosCalendarView[];
  anchor: Date;
  validRange?: { from: string; to: string };
  holidayState?: AzuosEventCalendarProps['data']['holidayState'];
  onHolidayStateChange?: (state: string) => void;
  onViewChange: (view: AzuosCalendarView) => void;
  onAnchorChange: (anchor: Date) => void;
};

/**
 * A BARRA: hoje, anterior e próximo e o título à esquerda; "Feriados de" e as visões à direita.
 * As visões são o mesmo segmentado de "Cards | Calendário | Kanban" — um jeito só de trocar de
 * visão no sistema inteiro.
 */
function CalendarToolbar(props: ToolbarProps) {
  const { view, views, anchor, validRange, onAnchorChange } = props;
  const today = todayDate();

  return (
    <header className="border-border flex flex-wrap items-center justify-between gap-3 border-b p-3">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <AzuosActionButton
          data={{ label: 'Hoje' }}
          ui={{ variant: 'secondary', size: 'sm' }}
          state={{ isDisabled: !isInside(toDay(today), validRange) }}
          actions={{ onClick: () => onAnchorChange(today) }}
        />
        <div className="flex items-center gap-1">
          <ShiftButton {...props} step={-1} />
          <ShiftButton {...props} step={1} />
        </div>
        <h2 className="truncate text-lg font-semibold first-letter:uppercase">
          {titleOf(view, anchor)}
        </h2>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <HolidayStatePicker {...props} />
        <ViewPicker view={view} views={views} onViewChange={props.onViewChange} />
      </div>
    </header>
  );
}

function ShiftButton({
  view,
  anchor,
  validRange,
  onAnchorChange,
  step,
}: ToolbarProps & { step: 1 | -1 }) {
  const label =
    step === 1
      ? `Próximo: ${VIEW_LABELS[view].toLowerCase()}`
      : `Anterior: ${VIEW_LABELS[view].toLowerCase()}`;

  return (
    <AzuosActionButton
      data={{ label }}
      ui={{
        variant: 'secondary',
        size: 'sm',
        isIconOnly: true,
        icon: step === 1 ? ChevronRight : ChevronLeft,
      }}
      state={{ isDisabled: !canShift(view, anchor, step, validRange) }}
      actions={{ onClick: () => onAnchorChange(shiftAnchor(view, anchor, step)) }}
    />
  );
}

function ViewPicker({
  view,
  views,
  onViewChange,
}: Pick<ToolbarProps, 'view' | 'views' | 'onViewChange'>) {
  if (views.length < 2) return null;

  return (
    <AzuosSegmentedControl
      data={{ value: view, options: views.map((value) => ({ value, label: VIEW_LABELS[value] })) }}
      ui={{ ariaLabel: 'Visualização do calendário' }}
      actions={{ onChange: (value) => onViewChange(value as AzuosCalendarView) }}
    />
  );
}

/**
 * "Feriados de: Goiás (GO)" — a UF dos feriados estaduais. Combobox, e não select: são 27 UFs, e
 * digitar "par" acha Paraná, Paraíba e Pará mais rápido do que rolar.
 */
function HolidayStatePicker({ holidayState, onHolidayStateChange }: ToolbarProps) {
  if (!holidayState || !onHolidayStateChange) return null;

  return (
    <div className="flex items-center gap-2">
      <span aria-hidden="true" className="text-muted-foreground text-sm">
        Feriados de
      </span>
      <AzuosComboboxField
        data={holidayState}
        ui={{
          ariaLabel: 'Estado dos feriados',
          placeholder: 'Escolha a UF',
          searchPlaceholder: 'Buscar estado…',
          emptyLabel: 'Nenhum estado com esse nome',
          className: 'w-52',
        }}
        actions={{ onChange: onHolidayStateChange }}
      />
    </div>
  );
}

function CalendarBody(props: ViewProps & { view: AzuosCalendarView }) {
  if (props.view === 'week') return <TimeGridView {...props} days={weekDays(props.anchor)} />;
  if (props.view === 'day') return <TimeGridView {...props} days={[props.anchor]} />;
  if (props.view === 'list') return <ListView {...props} />;
  if (props.view === 'year') return <YearView {...props} />;

  return <MonthView {...props} />;
}

/* ================================ MÊS ================================ */

/** Até três eventos por dia; o resto vira "+2 mais", que abre o dia. */
const MONTH_VISIBLE_EVENTS = 3;

function MonthView(props: ViewProps) {
  const weeks = monthWeeks(props.anchor);

  return (
    <div role="grid" aria-label={titleOf('month', props.anchor)} className="flex h-full flex-col">
      <div role="row" className="grid grid-cols-7">
        {weeks[0]!.map((day) => (
          <span
            key={toDay(day)}
            role="columnheader"
            className="text-muted-foreground py-2 text-center text-xs font-medium"
          >
            {weekdayLabel(day)}
          </span>
        ))}
      </div>
      <div className="grid flex-1 auto-rows-fr">
        {weeks.map((week) => (
          <div key={toDay(week[0]!)} role="row" className="grid grid-cols-7">
            {week.map((day) => (
              <MonthCell key={toDay(day)} {...props} date={day} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function MonthCell(props: ViewProps & { date: Date }) {
  const { date, anchor, entries, holidays, validRange } = props;
  const day = toDay(date);
  const dayEntries = entriesOn(entries, day);
  const names = holidays.get(day) ?? [];
  const isOutside = !isSameMonthOf(date, anchor) || !isInside(day, validRange);
  const hidden = dayEntries.length - MONTH_VISIBLE_EVENTS;

  return (
    <div
      role="gridcell"
      className={cn(
        'border-border flex flex-col gap-1 border-t border-l p-1.5 first:border-l-0',
        props.isFill ? 'min-h-16' : 'min-h-28',
        names.length > 0 && 'bg-muted',
      )}
    >
      <div className={cn('flex items-start justify-between gap-1', isOutside && 'opacity-40')}>
        <HolidayName names={names} />
        <DayNumber
          date={date}
          isDisabled={!isInside(day, validRange)}
          onOpenDay={props.onOpenDay}
        />
      </div>
      <div className={cn('flex min-w-0 flex-col gap-1', isOutside && 'opacity-50')}>
        {dayEntries.slice(0, MONTH_VISIBLE_EVENTS).map((entry) => (
          <EventChip key={entry.event.id} entry={entry} onEventClick={props.onEventClick} />
        ))}
        {hidden > 0 ? (
          <button
            type="button"
            onClick={() => props.onOpenDay(day)}
            className="rounded-chip text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 self-start px-1 text-xs font-semibold focus-visible:ring-[3px] focus-visible:outline-none"
          >
            +{hidden} mais
          </button>
        ) : null}
      </div>
    </div>
  );
}

function HolidayName({ names }: { names: readonly string[] }) {
  if (names.length === 0) return <span />;

  return (
    <span className="text-muted-foreground min-w-0 truncate pt-0.5 text-xs font-medium">
      {names.join(' · ')}
    </span>
  );
}

/** O número do dia abre o dia; hoje é a bolinha cheia da marca. */
function DayNumber({
  date,
  isDisabled,
  onOpenDay,
}: {
  date: Date;
  isDisabled: boolean;
  onOpenDay: (day: string) => void;
}) {
  const day = toDay(date);

  return (
    <button
      type="button"
      disabled={isDisabled}
      aria-label={`Abrir ${longDayLabel(date)}`}
      onClick={() => onOpenDay(day)}
      className={cn(
        'hover:bg-accent focus-visible:ring-ring/50 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors focus-visible:ring-[3px] focus-visible:outline-none disabled:pointer-events-none',
        day === toDay(todayDate()) && 'bg-primary text-primary-foreground hover:bg-primary',
      )}
    >
      {date.getDate()}
    </button>
  );
}

/* ========================== SEMANA E DIA ========================== */

/** A altura de uma hora na grade, em pixels: meia hora ainda cabe uma linha de texto. */
const HOUR_HEIGHT = 48;

function TimeGridView(props: ViewProps & { days: Date[] }) {
  const { days, entries } = props;
  const dayKeys = days.map(toDay);
  const inView = entries.filter((entry) => dayKeys.includes(entry.day));
  const hours = visibleHours(inView);

  return (
    <div className="flex flex-col">
      <div className="border-border flex border-b">
        <div className="w-14 shrink-0" />
        {days.map((date) => (
          <div
            key={toDay(date)}
            className="border-border flex flex-1 items-center justify-center gap-1 border-l py-2"
          >
            <span className="text-muted-foreground text-xs font-medium">{weekdayLabel(date)}</span>
            <DayNumber
              date={date}
              isDisabled={!isInside(toDay(date), props.validRange)}
              onOpenDay={props.onOpenDay}
            />
          </div>
        ))}
      </div>
      <AllDayRow {...props} />
      <div className={cn('overflow-y-auto', !props.isFill && 'max-h-[640px]')}>
        <div className="flex">
          <HourLabels hours={hours} />
          {days.map((date) => (
            <DayColumn key={toDay(date)} {...props} date={date} hours={hours} />
          ))}
        </div>
      </div>
    </div>
  );
}

/** A faixa de "dia inteiro": os feriados e o que não tem hora, acima da grade. */
function AllDayRow(props: ViewProps & { days: Date[] }) {
  const allDay = props.days.map((date) => {
    const day = toDay(date);

    return {
      day,
      names: props.holidays.get(day) ?? [],
      entries: entriesOn(props.entries, day).filter((entry) => entry.startMinute === null),
    };
  });
  if (allDay.every((cell) => cell.names.length === 0 && cell.entries.length === 0)) return null;

  return (
    <div className="border-border flex border-b">
      <span className="text-muted-foreground flex w-14 shrink-0 items-center justify-end pr-2 text-right text-xs leading-tight">
        dia inteiro
      </span>
      {allDay.map((cell) => (
        <div
          key={cell.day}
          className="border-border flex min-w-0 flex-1 flex-col gap-1 border-l p-1"
        >
          {cell.names.map((name) => (
            <span
              key={name}
              className="rounded-chip bg-muted text-muted-foreground truncate px-1.5 py-0.5 text-xs font-medium"
            >
              {name}
            </span>
          ))}
          {cell.entries.map((entry) => (
            <EventChip key={entry.event.id} entry={entry} onEventClick={props.onEventClick} />
          ))}
        </div>
      ))}
    </div>
  );
}

function HourLabels({ hours }: { hours: readonly number[] }) {
  return (
    <div className="w-14 shrink-0">
      {hours.map((hour, index) => (
        <div key={hour} className="relative" style={{ height: HOUR_HEIGHT }}>
          {index > 0 ? (
            <span className="text-muted-foreground absolute -top-2 right-2 text-xs">
              {clockOf(hour * 60)}
            </span>
          ) : null}
        </div>
      ))}
    </div>
  );
}

function DayColumn(props: ViewProps & { date: Date; hours: readonly number[] }) {
  const day = toDay(props.date);
  const placed = placeTimed(entriesOn(props.entries, day), props.hours);
  const hasHoliday = (props.holidays.get(day) ?? []).length > 0;

  return (
    <div className={cn('border-border relative flex-1 border-l', hasHoliday && 'bg-muted')}>
      {props.hours.map((hour, index) => (
        <div
          key={hour}
          className={cn(index > 0 && 'border-border border-t')}
          style={{ height: HOUR_HEIGHT }}
        />
      ))}
      {placed.map((entry) => (
        <div
          key={entry.event.id}
          className="absolute p-0.5"
          style={{
            top: `${entry.top * 100}%`,
            height: `${entry.height * 100}%`,
            left: `${entry.left * 100}%`,
            width: `${entry.width * 100}%`,
          }}
        >
          <EventChip entry={entry} isBlock onEventClick={props.onEventClick} />
        </div>
      ))}
      <NowLine day={day} hours={props.hours} />
    </div>
  );
}

/** A linha de agora, na coluna de hoje — onde o dia está. */
function NowLine({ day, hours }: { day: string; hours: readonly number[] }) {
  const now = new Date();
  if (day !== toDay(now)) return null;
  const minute = now.getHours() * 60 + now.getMinutes();
  const gridStart = (hours[0] ?? 0) * 60;
  const top = (minute - gridStart) / (hours.length * 60);
  if (top < 0 || top > 1) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 z-10"
      style={{ top: `${top * 100}%` }}
    >
      <div className="bg-primary h-0.5" />
      <div className="bg-primary absolute -top-1 -left-1 size-2.5 rounded-full" />
    </div>
  );
}

/* ================================ LISTA ================================ */

function ListView(props: ViewProps) {
  const groups = listGroups(props);

  if (groups.length === 0) {
    return (
      <div className="text-muted-foreground flex flex-col items-center justify-center gap-2 py-16">
        <CalendarX2 aria-hidden="true" className="size-8" />
        <p className="text-sm">Nada neste mês.</p>
      </div>
    );
  }

  return (
    <div
      className={cn('flex flex-col gap-5 overflow-y-auto p-4', !props.isFill && 'max-h-[640px]')}
    >
      {groups.map((group) => (
        <section
          key={group.day}
          aria-label={longDayLabel(toDate(group.day))}
          className="flex flex-col gap-2"
        >
          <h3 className="text-sm font-semibold first-letter:uppercase">
            {longDayLabel(toDate(group.day))}
          </h3>
          {group.names.map((name) => (
            <p key={name} className="rounded-box bg-muted text-muted-foreground px-3 py-2 text-sm">
              Feriado · {name}
            </p>
          ))}
          {group.entries.map((entry) => (
            <ListRow key={entry.event.id} entry={entry} onEventClick={props.onEventClick} />
          ))}
        </section>
      ))}
    </div>
  );
}

/** Os dias do mês que têm alguma coisa — evento ou feriado —, em ordem. */
function listGroups({ anchor, entries, holidays }: ViewProps) {
  const { from, to } = visibleRangeOf('list', anchor);
  const days = new Set<string>();
  for (const entry of entries) days.add(entry.day);
  for (const day of holidays.keys()) days.add(day);

  return [...days]
    .filter((day) => day >= from && day <= to)
    .sort()
    .map((day) => ({ day, names: holidays.get(day) ?? [], entries: entriesOn(entries, day) }));
}

function ListRow({ entry, onEventClick }: { entry: Entry; onEventClick?: (id: string) => void }) {
  const content = (
    <>
      <span
        aria-hidden="true"
        className="size-2.5 shrink-0 rounded-full"
        style={{ backgroundColor: colorOf(entry.event) }}
      />
      <span className="text-muted-foreground w-20 shrink-0">{timeLabel(entry)}</span>
      <span className="min-w-0 truncate font-medium">{entry.event.title}</span>
    </>
  );
  const className =
    'flex w-full items-center gap-3 rounded-box bg-card shadow-card px-3 py-2 text-left text-sm';
  if (!onEventClick) return <div className={className}>{content}</div>;

  return (
    <button
      type="button"
      onClick={() => onEventClick(entry.event.id)}
      className={cn(
        className,
        'hover:bg-accent focus-visible:ring-ring/50 cursor-pointer transition-colors focus-visible:ring-[3px] focus-visible:outline-none',
      )}
    >
      {content}
    </button>
  );
}

/* ================================ ANO ================================ */

function YearView(props: ViewProps) {
  return (
    <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {yearMonths(props.anchor).map((month) => (
        <YearMonth key={toDay(month)} {...props} month={month} />
      ))}
    </div>
  );
}

function YearMonth(props: ViewProps & { month: Date }) {
  const weeks = monthWeeks(props.month);

  return (
    <div className="rounded-box border-border flex flex-col overflow-hidden border">
      <button
        type="button"
        onClick={() => props.onOpenMonth(props.month)}
        className="border-border hover:bg-accent focus-visible:ring-ring/50 border-b px-3 py-2 text-sm font-semibold first-letter:uppercase focus-visible:ring-[3px] focus-visible:outline-none"
      >
        {monthLabel(props.month)}
      </button>
      <div className="grid grid-cols-7 gap-0.5 p-2 text-center">
        {weeks[0]!.map((day) => (
          <span key={toDay(day)} className="text-muted-foreground text-xs font-medium">
            {weekdayInitial(day)}
          </span>
        ))}
        {weeks.flat().map((day) => (
          <YearDay key={toDay(day)} {...props} date={day} />
        ))}
      </div>
    </div>
  );
}

/**
 * O dia no ano: o número, até três bolinhas na cor dos eventos (no calor, a cor da escala) e o
 * feriado no fundo neutro. Passar o mouse diz o que há no dia.
 */
function YearDay(props: ViewProps & { month: Date; date: Date }) {
  const { date, month } = props;
  if (!isSameMonthOf(date, month)) return <span aria-hidden="true" />;
  const day = toDay(date);
  const dayEntries = entriesOn(props.entries, day);
  const names = props.holidays.get(day) ?? [];
  const summary = [...names, ...dayEntries.map((entry) => entry.event.title)].join(' · ');

  return (
    <AzuosTooltip data={{ content: summary }}>
      <button
        type="button"
        disabled={!isInside(day, props.validRange)}
        aria-label={[longDayLabel(date), summary].filter(Boolean).join(': ')}
        onClick={() => props.onOpenDay(day)}
        className={cn(
          'group rounded-chip focus-visible:ring-ring/50 flex h-10 flex-col items-center justify-center gap-0.5 text-xs focus-visible:ring-[3px] focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40',
        )}
      >
        {/* O fundo (feriado, hoje, realce) mora na bolinha do número, e não no botão: o botão é
            mais largo que alto, e pintado inteiro virava uma mancha torta em volta do número. */}
        <span
          className={cn(
            'flex size-7 items-center justify-center rounded-full font-medium',
            dayLook(day, names),
          )}
        >
          {date.getDate()}
        </span>
        <span className="flex h-1.5 gap-0.5">
          {dayEntries.slice(0, 3).map((entry) => (
            <span
              key={entry.event.id}
              className="size-1.5 rounded-full"
              style={{ backgroundColor: colorOf(entry.event) }}
            />
          ))}
        </span>
      </button>
    </AzuosTooltip>
  );
}

/** A bolinha do dia no ano: hoje é a cor da marca, feriado o cinza, e o resto realça no mouse. */
function dayLook(day: string, holidayNames: readonly string[]): string {
  if (day === toDay(todayDate())) return 'bg-primary text-primary-foreground';
  if (holidayNames.length > 0) return 'bg-muted group-hover:bg-accent';

  return 'group-hover:bg-accent';
}

/* ============================== O EVENTO ============================== */

/**
 * O evento na grade. O que abre alguma coisa PARECE clicável: botão, mãozinha, realce e alcance
 * pelo teclado. Sem `onEventClick`, um bloco parado — prometer um clique que não faz nada é pior.
 */
function EventChip({
  entry,
  isBlock = false,
  onEventClick,
}: {
  entry: Entry;
  isBlock?: boolean;
  onEventClick?: (id: string) => void;
}) {
  const { event } = entry;
  const color = colorOf(event);
  const style = { backgroundColor: color, color: event.contrastColor ?? contrastColorOf(color) };
  const className = cn(
    'flex w-full min-w-0 gap-1 overflow-hidden px-1.5 py-0.5 text-left text-xs',
    /* Na grade de horas, a hora e o nome na MESMA linha: meia hora tem a altura de uma linha só,
       e empilhar escondia o nome. */
    isBlock ? 'rounded-box h-full items-start' : 'rounded-chip items-center',
  );
  const content = (
    <>
      {entry.startMinute !== null ? (
        <span className="shrink-0 font-semibold">{clockOf(entry.startMinute)}</span>
      ) : null}
      <span className="truncate">{event.title}</span>
    </>
  );
  if (!onEventClick) return wrapStatic(className, style, content);

  return (
    <button
      type="button"
      onClick={() => onEventClick(event.id)}
      className={cn(
        className,
        'focus-visible:ring-ring/50 cursor-pointer transition hover:shadow-xs hover:brightness-110 focus-visible:ring-[3px] focus-visible:outline-none',
      )}
      style={style}
    >
      {content}
    </button>
  );
}

function wrapStatic(
  className: string,
  style: { backgroundColor: string; color: string },
  content: ReactNode,
) {
  return (
    <div className={className} style={style}>
      {content}
    </div>
  );
}

/** "09:00" ou "Dia inteiro" — a hora na lista. */
function timeLabel(entry: Entry): string {
  if (entry.startMinute === null) return 'Dia inteiro';

  return clockOf(entry.startMinute);
}

/** Sem cor escolhida, o azul da marca. */
function colorOf(event: AzuosCalendarEvent): string {
  return event.color ?? 'var(--primary)';
}

/**
 * O texto sobre a cor do evento. `--black` e `--white` são os mesmos nos dois temas — o contraste
 * é com a cor do evento, que não muda com o tema.
 */
function contrastColorOf(color: string): string {
  if (!color.startsWith('#')) return 'var(--primary-foreground)';

  return isLightColor(color) ? 'var(--black)' : 'var(--white)';
}

/** Enquanto o período novo chega, o calendário fica onde está — e diz que está carregando. */
function LoadingBadge() {
  return (
    <span
      role="status"
      className="rounded-chip bg-card text-muted-foreground absolute top-2 right-2 z-20 px-2 py-0.5 text-xs shadow-xs"
    >
      Carregando…
    </span>
  );
}
