import { apiDateTimeToInput, apiDateToInput, dateInputToApi, dateTimeInputToApi, formatApiDate } from './date.util';

describe('date.util', () => {
  it('sends date inputs as RFC3339 at UTC midnight, and leaves empty ones out', () => {
    expect(dateInputToApi('2026-12-20')).toBe('2026-12-20T00:00:00Z');
    expect(dateInputToApi('')).toBeUndefined();
    expect(dateInputToApi(null)).toBeUndefined();
  });

  it('reads API dates back into date inputs without shifting the day', () => {
    expect(apiDateToInput('2026-12-20T00:00:00Z')).toBe('2026-12-20');
    expect(apiDateToInput('2026-12-20T00:00:00-03:00')).toBe('2026-12-20');
    expect(apiDateToInput('0001-01-01T00:00:00Z')).toBe('');
    expect(apiDateToInput(undefined)).toBe('');
  });

  it('round-trips local date-times through UTC', () => {
    const api = dateTimeInputToApi('2027-01-15T10:30')!;
    expect(api).toMatch(/Z$/);
    expect(new Date(api).getTime()).toBe(new Date(2027, 0, 15, 10, 30).getTime());
    expect(apiDateTimeToInput(api)).toBe('2027-01-15T10:30');
    expect(dateTimeInputToApi('')).toBeUndefined();
    expect(apiDateTimeToInput('0001-01-01T00:00:00Z')).toBe('');
  });

  it('formats date-only values for display', () => {
    expect(formatApiDate('2026-12-20T00:00:00Z')).toBe('Dec 20, 2026');
    expect(formatApiDate('')).toBe('');
  });
});
