/** Tailwind classes shared by the hand-written forms and tables. */
export const INPUT = 'mt-1 focus:ring-indigo-500 focus:border-indigo-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md px-3 py-2 border disabled:bg-gray-100';
export const LABEL = 'block text-sm font-medium text-gray-700';
export const ERROR = 'mt-1 text-sm text-red-600';
export const TH = 'px-3 py-3.5 text-left text-sm font-semibold text-gray-900';
export const TH_FIRST = 'py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-gray-900 sm:pl-6';
export const TD = 'whitespace-nowrap px-3 py-4 text-sm text-gray-500';
export const TD_FIRST = 'whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-gray-900 sm:pl-6';
export const TD_ACTIONS = 'relative whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-6 space-x-3';
export const PRIMARY_BUTTON = 'inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50';
export const SECONDARY_BUTTON = 'inline-flex justify-center py-2 px-4 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50';

/** Number input value -> number, or undefined when left empty. */
export function optionalNumber(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  const n = Number(value);
  return Number.isNaN(n) ? undefined : n;
}
