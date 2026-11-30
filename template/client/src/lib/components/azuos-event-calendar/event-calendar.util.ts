import {
  addDays,
  addMonths,
  addWeeks,
  addYears,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  endOfYear,
  format,
  isValid,
  parse,
  startOfMonth,
  startOfWeek,
  startOfYear,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';

/**
 * A LÓGICA DO CALENDÁRIO DA CASA — datas, períodos e a arrumação dos eventos, sem tela.
 *
 * O desenho veio da big-calendar (MIT, github.com/lramos33/big-calendar); o código é nosso. Dia é
 * texto `aaaa-mm-dd` em tudo o que entra e sai: data de calendário não tem fuso. Por dentro, a
 * conta é com `Date` LOCAL, que é o que a pessoa vê — ler em UTC trocaria o dia à noite.
 */
export const CALENDAR_VIEWS = ['month', 'week', 'day', 'list', 'year'] as const;

export type AzuosCalendarView = (typeof CALENDAR_VIEWS)[number];

export const VIEW_LABELS: Record<AzuosCalendarView, string> = {
  month: 'Mês',
  week: 'Semana',
  day: 'Dia',
  list: 'Lista',
  year: 'Ano',
};

/** A semana começa no domingo, como na folhinha da parede. */
const WEEK = { weekStartsOn: 0 } as const;

const DAY_FORMAT = 'yyyy-MM-dd';

/** `aaaa-mm-dd` → o dia, ao meio-dia local (meio-dia nunca escorrega de dia no horário de verão). */
export function toDate(day: string): Date {
  const date = parse(day.slice(0, 10), DAY_FORMAT, new Date(2000, 0, 1, 12));
  if (!isValid(date)) return todayDate();

  return date;
}

export function toDay(date: Date): string {
  return format(date, DAY_FORMAT);
}

export function todayDate(): Date {
  const now = new Date();

  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
}

/** O que cada visão mostra, com as duas pontas dentro. O mês inclui as sobras das semanas. */
export function visibleRangeOf(
  view: AzuosCalendarView,
  anchor: Date,
): { from: string; to: string } {
  const [from, to] = boundsOf(view, anchor);

  return { from: toDay(from), to: toDay(to) };
}

function boundsOf(view: AzuosCalendarView, anchor: Date): [Date, Date] {
  if (view === 'month') {
    return [startOfWeek(startOfMonth(anchor), WEEK), endOfWeek(endOfMonth(anchor), WEEK)];
  }
  if (view === 'week') return [startOfWeek(anchor, WEEK), endOfWeek(anchor, WEEK)];
  if (view === 'day') return [anchor, anchor];
  if (view === 'year') return [startOfYear(anchor), endOfYear(anchor)];

  return [startOfMonth(anchor), endOfMonth(anchor)];
}

/** Anterior e próximo: um passo do tamanho da visão. */
export function shiftAnchor(view: AzuosCalendarView, anchor: Date, step: 1 | -1): Date {
  if (view === 'week') return addWeeks(anchor, step);
  if (view === 'day') return addDays(anchor, step);
  if (view === 'year') return addYears(anchor, step);

  return addMonths(anchor, step);
}

/** O título da barra: "novembro de 2026", "9 – 15 de nov. de 2026", "2026". */
export function titleOf(view: AzuosCalendarView, anchor: Date): string {
  if (view === 'year') return format(anchor, 'yyyy');
  if (view === 'day') return format(anchor, "EEEE, d 'de' MMMM 'de' yyyy", { locale: ptBR });
  if (view === 'week') return weekTitle(anchor);

  return format(anchor, "MMMM 'de' yyyy", { locale: ptBR });
}

function weekTitle(anchor: Date): string {
  const from = startOfWeek(anchor, WEEK);
  const to = endOfWeek(anchor, WEEK);
  const end = format(to, "d 'de' MMM 'de' yyyy", { locale: ptBR });
  if (from.getMonth() === to.getMonth()) return `${format(from, 'd')} – ${end}`;

  return `${format(from, "d 'de' MMM", { locale: ptBR })} – ${end}`;
}

/** As semanas do mês, cada uma com os sete dias — as sobras dos meses vizinhos inclusas. */
export function monthWeeks(anchor: Date): Date[][] {
  const [from, to] = boundsOf('month', anchor);
  const days = eachDayOfInterval({ start: from, end: to });

  return Array.from({ length: days.length / 7 }, (_, week) => days.slice(week * 7, week * 7 + 7));
}

export function weekDays(anchor: Date): Date[] {
  return eachDayOfInterval({ start: startOfWeek(anchor, WEEK), end: endOfWeek(anchor, WEEK) });
}

/** Os doze meses do ano da âncora — o primeiro dia de cada um. */
export function yearMonths(anchor: Date): Date[] {
  return Array.from({ length: 12 }, (_, month) => new Date(anchor.getFullYear(), month, 1, 12));
}

/** "dom", "seg"… — o cabeçalho das colunas. Escrito aqui: o date-fns tira o acento do "sáb". */
const WEEKDAY_LABELS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'] as const;

export function weekdayLabel(date: Date): string {
  return WEEKDAY_LABELS[date.getDay()]!;
}

/** "D", "S", "T"… — a letra do dia, no mês miúdo da visão de ano. */
export function weekdayInitial(date: Date): string {
  return format(date, 'EEEEE', { locale: ptBR });
}

export function monthLabel(date: Date): string {
  return format(date, 'MMMM', { locale: ptBR });
}

/** "segunda-feira, 9 de novembro" — o grupo de um dia na lista. */
export function longDayLabel(date: Date): string {
  return format(date, "EEEE, d 'de' MMMM", { locale: ptBR });
}

export function isSameMonthOf(date: Date, anchor: Date): boolean {
  return date.getFullYear() === anchor.getFullYear() && date.getMonth() === anchor.getMonth();
}

/**
 * O EVENTO JÁ LIDO — o dia, e o minuto do começo e do fim quando há hora. Sem hora, é de dia
 * inteiro. Sem fim, meia hora: uma tarefa marcada às 9h ocupa um pedaço da grade.
 */
export type CalendarEntry<TEvent> = {
  event: TEvent;
  day: string;
  startMinute: number | null;
  endMinute: number;
};

const DEFAULT_DURATION = 30;

export function toEntry<TEvent extends { start: string; end?: string }>(
  event: TEvent,
): CalendarEntry<TEvent> {
  const startMinute = minuteOf(event.start);
  const endMinute = event.end ? minuteOf(event.end) : null;
  const start = startMinute ?? 0;

  return {
    event,
    day: event.start.slice(0, 10),
    startMinute,
    endMinute: Math.max(start + 15, endMinute ?? start + DEFAULT_DURATION),
  };
}

/** `aaaa-mm-ddThh:mm` → minutos desde a meia-noite; sem hora, `null`. */
export function minuteOf(value: string): number | null {
  const match = /T(\d{2}):(\d{2})/.exec(value);
  if (!match) return null;

  return Number(match[1]) * 60 + Number(match[2]);
}

/** "09:00" — o minuto escrito como hora. */
export function clockOf(minute: number): string {
  const hours = String(Math.floor(minute / 60)).padStart(2, '0');

  return `${hours}:${String(minute % 60).padStart(2, '0')}`;
}

/** Os eventos de um dia, os de dia inteiro primeiro e os demais pela hora. */
export function entriesOn<TEvent>(
  entries: readonly CalendarEntry<TEvent>[],
  day: string,
): CalendarEntry<TEvent>[] {
  return entries
    .filter((entry) => entry.day === day)
    .sort((a, b) => (a.startMinute ?? -1) - (b.startMinute ?? -1));
}

/**
 * As horas da grade de semana e de dia: o expediente (6h às 22h), alargado quando há evento
 * fora dele — a madrugada inteira empurrava o trabalho para baixo da dobra, e esconder o evento
 * das 23h seria pior.
 */
export function visibleHours(entries: readonly CalendarEntry<unknown>[]): number[] {
  const timed = entries.filter((entry) => entry.startMinute !== null);
  const first = Math.min(
    WORKDAY.from,
    ...timed.map((entry) => Math.floor(entry.startMinute! / 60)),
  );
  const last = Math.max(WORKDAY.to, ...timed.map((entry) => Math.ceil(entry.endMinute / 60)));

  return Array.from({ length: Math.min(last, 24) - first }, (_, index) => first + index);
}

const WORKDAY = { from: 6, to: 22 };

/**
 * ONDE CADA EVENTO DE HORA CAI NA COLUNA DO DIA — em fração da grade. Os que se cruzam dividem a
 * largura em faixas; o que não cruza com ninguém ocupa a coluna inteira.
 */
export type PlacedEntry<TEvent> = CalendarEntry<TEvent> & {
  top: number;
  height: number;
  left: number;
  width: number;
};

export function placeTimed<TEvent>(
  entries: readonly CalendarEntry<TEvent>[],
  hours: readonly number[],
): PlacedEntry<TEvent>[] {
  const gridStart = (hours[0] ?? 0) * 60;
  const gridSize = hours.length * 60;
  const timed = entries
    .filter((entry) => entry.startMinute !== null)
    .sort((a, b) => a.startMinute! - b.startMinute!);
  const lanes = laneOf(timed);

  return timed.map((entry, index) => {
    const { lane, laneCount } = lanes[index]!;

    return {
      ...entry,
      top: (entry.startMinute! - gridStart) / gridSize,
      height: (entry.endMinute - entry.startMinute!) / gridSize,
      left: lane / laneCount,
      width: 1 / laneCount,
    };
  });
}

/** A faixa de cada evento dentro do grupo de eventos que se cruzam. */
function laneOf(timed: readonly CalendarEntry<unknown>[]): { lane: number; laneCount: number }[] {
  const result: { lane: number; laneCount: number }[] = [];
  let cluster: number[] = [];
  let laneEnds: number[] = [];
  let clusterEnd = -1;

  const closeCluster = () => {
    for (const index of cluster) result[index]!.laneCount = laneEnds.length;
    cluster = [];
    laneEnds = [];
  };

  timed.forEach((entry, index) => {
    if (entry.startMinute! >= clusterEnd) closeCluster();
    const free = laneEnds.findIndex((end) => end <= entry.startMinute!);
    const lane = free === -1 ? laneEnds.length : free;
    laneEnds[lane] = entry.endMinute;
    clusterEnd = Math.max(clusterEnd, entry.endMinute);
    cluster.push(index);
    result[index] = { lane, laneCount: 1 };
  });
  closeCluster();

  return result;
}

/** Fora da janela (o bloco do painel), não se navega: os botões de anterior e próximo travam. */
export function canShift(
  view: AzuosCalendarView,
  anchor: Date,
  step: 1 | -1,
  validRange: { from: string; to: string } | undefined,
): boolean {
  if (!validRange) return true;
  /* O mês conta pelos dias DELE, não pelas sobras das semanas: dezembro começa a grade em 29 de
     novembro, e não por isso está dentro de uma janela que acaba em novembro. */
  const next = visibleRangeOf(view === 'month' ? 'list' : view, shiftAnchor(view, anchor, step));
  if (step === 1) return next.from <= validRange.to;

  return next.to >= validRange.from;
}

/** O dia está dentro da janela? Sem janela, sempre. */
export function isInside(
  day: string,
  validRange: { from: string; to: string } | undefined,
): boolean {
  if (!validRange) return true;

  return day >= validRange.from && day <= validRange.to;
}
