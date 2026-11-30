import { describe, expect, it } from 'vitest';

import {
  canShift,
  clockOf,
  entriesOn,
  isInside,
  minuteOf,
  monthWeeks,
  placeTimed,
  shiftAnchor,
  titleOf,
  toDate,
  toDay,
  todayDate,
  toEntry,
  visibleHours,
  visibleRangeOf,
  weekDays,
  weekdayInitial,
  weekdayLabel,
  yearMonths,
} from './event-calendar.util';

const NOV_9 = toDate('2026-11-09');

describe('visibleRangeOf', () => {
  // feliz
  it('shows the whole weeks of the month, the leftovers of the neighbours included', () => {
    expect(visibleRangeOf('month', NOV_9)).toEqual({ from: '2026-11-01', to: '2026-12-05' });
  });

  // feliz
  it('answers the week from sunday, the day itself, the month of the list and the year', () => {
    expect(visibleRangeOf('week', NOV_9)).toEqual({ from: '2026-11-08', to: '2026-11-14' });
    expect(visibleRangeOf('day', NOV_9)).toEqual({ from: '2026-11-09', to: '2026-11-09' });
    expect(visibleRangeOf('list', NOV_9)).toEqual({ from: '2026-11-01', to: '2026-11-30' });
    expect(visibleRangeOf('year', NOV_9)).toEqual({ from: '2026-01-01', to: '2026-12-31' });
  });
});

describe('shiftAnchor', () => {
  // feliz
  it('steps by the size of the view', () => {
    expect(toDay(shiftAnchor('month', NOV_9, 1))).toBe('2026-12-09');
    expect(toDay(shiftAnchor('list', NOV_9, -1))).toBe('2026-10-09');
    expect(toDay(shiftAnchor('week', NOV_9, 1))).toBe('2026-11-16');
    expect(toDay(shiftAnchor('day', NOV_9, -1))).toBe('2026-11-08');
    expect(toDay(shiftAnchor('year', NOV_9, 1))).toBe('2027-11-09');
  });
});

describe('titleOf', () => {
  // feliz
  it('writes the title in portuguese, for every view', () => {
    expect(titleOf('month', NOV_9)).toBe('novembro de 2026');
    expect(titleOf('year', NOV_9)).toBe('2026');
    expect(titleOf('day', NOV_9)).toBe('segunda-feira, 9 de novembro de 2026');
    expect(titleOf('week', NOV_9)).toBe('8 – 14 de nov de 2026');
  });

  // triste
  it('names both months when the week crosses from one to the other', () => {
    expect(titleOf('week', toDate('2026-11-30'))).toBe('29 de nov – 5 de dez de 2026');
  });
});

describe('the grids', () => {
  // feliz
  it('cuts the month into weeks of seven days, and the year into twelve months', () => {
    const weeks = monthWeeks(NOV_9);

    expect(weeks).toHaveLength(5);
    expect(weeks.every((week) => week.length === 7)).toBe(true);
    expect(weekDays(NOV_9).map(weekdayLabel)).toEqual([
      'dom',
      'seg',
      'ter',
      'qua',
      'qui',
      'sex',
      'sáb',
    ]);
    expect(weekdayInitial(NOV_9)).toBe('S');
    expect(yearMonths(NOV_9).map((month) => toDay(month).slice(0, 7))).toContain('2026-02');
  });

  // triste
  it('falls back to today on a day that is not a day', () => {
    expect(toDay(toDate('não é data'))).toBe(toDay(todayDate()));
  });
});

describe('the events', () => {
  // feliz
  it('reads the hour of an event, and gives half an hour to one with no end', () => {
    const entry = toEntry({ start: '2026-11-09T09:15' });

    expect(entry).toMatchObject({ day: '2026-11-09', startMinute: 555, endMinute: 585 });
    expect(clockOf(entry.startMinute!)).toBe('09:15');
  });

  // triste
  it('treats an event with no hour as all day, and an end before the start as a short block', () => {
    expect(minuteOf('2026-11-09')).toBeNull();
    expect(toEntry({ start: '2026-11-09T10:00', end: '2026-11-09T09:00' }).endMinute).toBe(615);
  });

  // feliz
  it('lists the events of a day with the all-day ones first, then by the hour', () => {
    const entries = [
      toEntry({ id: 'b', start: '2026-11-09T11:00' }),
      toEntry({ id: 'c', start: '2026-11-10T08:00' }),
      toEntry({ id: 'a', start: '2026-11-09' }),
      toEntry({ id: 'd', start: '2026-11-09T08:00' }),
    ];

    expect(entriesOn(entries, '2026-11-09').map((entry) => entry.event.id)).toEqual([
      'a',
      'd',
      'b',
    ]);
  });
});

describe('visibleHours', () => {
  // feliz
  it('shows the workday when everything fits in it', () => {
    const hours = visibleHours([toEntry({ start: '2026-11-09T09:00' })]);

    expect(hours[0]).toBe(6);
    expect(hours.at(-1)).toBe(21);
  });

  // triste
  it('widens the grid instead of hiding an event out of the workday', () => {
    const hours = visibleHours([
      toEntry({ start: '2026-11-09T04:30' }),
      toEntry({ start: '2026-11-09T23:00' }),
    ]);

    expect(hours[0]).toBe(4);
    expect(hours.at(-1)).toBe(23);
  });
});

describe('placeTimed', () => {
  const hours = Array.from({ length: 16 }, (_, index) => 6 + index);

  // feliz
  it('gives the whole column to an event that crosses nobody', () => {
    const [placed] = placeTimed(
      [toEntry({ start: '2026-11-09T06:00', end: '2026-11-09T08:00' })],
      hours,
    );

    expect(placed).toMatchObject({ top: 0, height: 2 / 16, left: 0, width: 1 });
  });

  // triste
  it('splits the width between events that cross, and frees it again after them', () => {
    const placed = placeTimed(
      [
        toEntry({ id: 'a', start: '2026-11-09T09:00', end: '2026-11-09T10:00' }),
        toEntry({ id: 'b', start: '2026-11-09T09:30', end: '2026-11-09T10:30' }),
        toEntry({ id: 'c', start: '2026-11-09T12:00' }),
        toEntry({ id: 'd', start: '2026-11-09' }),
      ],
      hours,
    );

    expect(placed.map((entry) => [entry.event.id, entry.left, entry.width])).toEqual([
      ['a', 0, 0.5],
      ['b', 0.5, 0.5],
      ['c', 0, 1],
    ]);
  });
});

describe('the window of a dashboard block', () => {
  const window = { from: '2026-11-01', to: '2026-11-30' };

  // feliz
  it('lets the person walk anywhere when there is no window', () => {
    expect(canShift('month', NOV_9, 1, undefined)).toBe(true);
    expect(isInside('1999-01-01', undefined)).toBe(true);
  });

  // triste
  it('locks the steps that leave the window, and the days outside it', () => {
    expect(canShift('month', NOV_9, 1, window)).toBe(false);
    expect(canShift('month', NOV_9, -1, window)).toBe(false);
    expect(canShift('week', NOV_9, 1, window)).toBe(true);
    expect(isInside('2026-12-01', window)).toBe(false);
  });
});
