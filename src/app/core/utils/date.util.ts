/**
 * Date conversions between HTML inputs and the Go backend.
 *
 * The backend uses Go's time.Time, which only accepts RFC3339 in JSON
 * (e.g. "2026-12-20T00:00:00Z"); a plain "2026-12-20" is rejected.
 */

/**
 * <input type="date"> value ("YYYY-MM-DD") -> RFC3339 at UTC midnight.
 * Returns undefined for empty input so the field can be left out of the payload.
 */
export function dateInputToApi(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  return `${value.substring(0, 10)}T00:00:00Z`;
}

/**
 * API date -> <input type="date"> value. Uses the calendar date as sent, so a
 * date stored at UTC midnight does not shift by a day in other time zones.
 * Go's zero time ("0001-01-01T00:00:00Z") is treated as "not set".
 */
export function apiDateToInput(value: string | null | undefined): string {
  if (!value || value.startsWith('0001-01-01')) return '';
  return /^\d{4}-\d{2}-\d{2}/.test(value) ? value.substring(0, 10) : '';
}

/**
 * <input type="datetime-local"> value (local time) -> RFC3339 in UTC.
 */
export function dateTimeInputToApi(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

/**
 * API timestamp -> <input type="datetime-local"> value in local time.
 */
export function apiDateTimeToInput(value: string | null | undefined): string {
  if (!value || value.startsWith('0001-01-01')) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * Display a date-only API value ("Dec 20, 2026"), without time-zone shifts.
 */
export function formatApiDate(value: string | null | undefined): string {
  const input = apiDateToInput(value);
  if (!input) return '';
  const [y, m, d] = input.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}
