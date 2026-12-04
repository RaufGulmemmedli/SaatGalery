/**
 * Sorğu panelləri üçün saf köməkçilər (server + klient).
 *
 * Vaxt qurşağı: Asia/Baku = UTC+4 (yay vaxtı yoxdur). Server UTC-də işləsə də
 * bütün tarixlər Bakı vaxtı ilə göstərilir və daxil edilən vaxt Bakı vaxtı sayılır.
 */

const BAKU_OFFSET_MS = 4 * 60 * 60 * 1000;

const pad = (n: number) => String(n).padStart(2, "0");

/** UTC sahələri Bakı divar saatını göstərən köməkçi tarix */
const shifted = (date: Date | string) => new Date(new Date(date).getTime() + BAKU_OFFSET_MS);

/** 04.12.2026 */
export function formatBakuDate(date: Date | string): string {
  const d = shifted(date);
  return `${pad(d.getUTCDate())}.${pad(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}`;
}

/** 04.12.2026 14:30 */
export function formatBakuDateTime(date: Date | string): string {
  const d = shifted(date);
  return `${formatBakuDate(date)} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

/** <input type="datetime-local"> dəyəri (Bakı vaxtı) */
export function toBakuInputValue(date: Date | string): string {
  const d = shifted(date);
  return (
    `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}` +
    `T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`
  );
}

/** datetime-local dəyərini Bakı vaxtı kimi oxuyur; yanlışdırsa null */
export function parseBakuInput(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/.exec(value);
  if (!m) return null;
  const [, y, mo, d, h, min] = m;
  const date = new Date(Date.UTC(+y, +mo - 1, +d, +h, +min) - BAKU_OFFSET_MS);
  // 31 fevral kimi mövcud olmayan tarixlər sürüşdürülməsin
  return toBakuInputValue(date) === value.slice(0, 16) ? date : null;
}

/** Bakı vaxtı ilə bu günün son anı */
export function bakuEndOfToday(now: Date = new Date()): Date {
  const d = shifted(now);
  return new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 23, 59, 59, 999) - BAKU_OFFSET_MS,
  );
}

/** Bakı vaxtı ilə sabah saat `hour` — datetime-local dəyəri kimi */
export function bakuTomorrowInput(hour: number, now: Date = new Date()): string {
  const day = toBakuInputValue(new Date(now.getTime() + 24 * 60 * 60 * 1000)).slice(0, 10);
  return `${day}T${pad(hour)}:00`;
}

const AZ_PHONE = /^\+994(\d{2})(\d{3})(\d{2})(\d{2})$/;

/** +994 50 123 45 67 */
export function formatPhone(phone: string): string {
  const m = AZ_PHONE.exec(phone);
  return m ? `+994 ${m[1]} ${m[2]} ${m[3]} ${m[4]}` : phone;
}

/** 050 123 45 67 */
export function localPhone(phone: string): string {
  const m = AZ_PHONE.exec(phone);
  return m ? `0${m[1]} ${m[2]} ${m[3]} ${m[4]}` : phone;
}
