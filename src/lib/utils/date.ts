import {
  format,
  formatDistanceToNow,
  differenceInDays,
  isToday as fnsIsToday,
  isFuture as fnsIsFuture,
  parseISO,
} from 'date-fns';
import { ko, enUS, ja, type Locale } from 'date-fns/locale';

type SupportedLocale = 'ko' | 'en' | 'ja';

const localeMap: Record<SupportedLocale, Locale> = {
  ko,
  en: enUS,
  ja,
};

function getLocale(locale: SupportedLocale = 'ko'): Locale {
  return localeMap[locale] ?? ko;
}

function toDate(input: string | Date): Date {
  if (typeof input === 'string') {
    return parseISO(input);
  }
  return input;
}

export function formatDate(
  date: string | Date,
  pattern: string = 'yyyy.MM.dd',
  locale: SupportedLocale = 'ko',
): string {
  return format(toDate(date), pattern, { locale: getLocale(locale) });
}

export function formatTime(
  date: string | Date,
  pattern: string = 'HH:mm',
  locale: SupportedLocale = 'ko',
): string {
  return format(toDate(date), pattern, { locale: getLocale(locale) });
}

export function formatDateTime(
  date: string | Date,
  pattern: string = 'yyyy.MM.dd HH:mm',
  locale: SupportedLocale = 'ko',
): string {
  return format(toDate(date), pattern, { locale: getLocale(locale) });
}

export function formatRelative(
  date: string | Date,
  locale: SupportedLocale = 'ko',
): string {
  return formatDistanceToNow(toDate(date), {
    addSuffix: true,
    locale: getLocale(locale),
  });
}

export function getDaysDiff(
  dateA: string | Date,
  dateB: string | Date = new Date(),
): number {
  return differenceInDays(toDate(dateA), toDate(dateB));
}

export function isToday(date: string | Date): boolean {
  return fnsIsToday(toDate(date));
}

export function isFuture(date: string | Date): boolean {
  return fnsIsFuture(toDate(date));
}

export function toISODateString(date: Date = new Date()): string {
  return format(date, 'yyyy-MM-dd');
}

export function toISOString(date: Date = new Date()): string {
  return date.toISOString();
}
