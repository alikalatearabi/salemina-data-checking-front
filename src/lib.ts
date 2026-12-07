// منطق بدون UI. با `npm test` آزمایش می‌شود.

export type Status = 'APPROVED' | 'NOT_APPROVED' | 'SUSPENDED';
export type Fields = Record<string, any>;
export type Product = Fields & { id: number; status: Status; edit: Fields | null };

export function toEnglishDigits(s: string): string {
  return s
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/٫/g, '.');
}

/** null یعنی خالی، NaN یعنی چیزی که عدد نیست. */
export function parseNumber(value: unknown): number | null {
  const s = toEnglishDigits(String(value ?? '')).replace('/', '.').trim();
  return s === '' ? null : Number(s);
}

export const NUMBER_FIELDS = ['per', 'calorie', 'sugar', 'fat', 'salt', 'trans_fatty_acids'];

export const LABELS: Record<string, string> = {
  product_name: 'نام محصول',
  brand: 'برند',
  barcode: 'بارکد',
  cluster: 'دسته',
  child_cluster: 'زیردسته',
  state_of_matter: 'نوع',
  per: 'مقدار مبنا',
  calorie: 'کالری',
  sugar: 'قند',
  fat: 'چربی',
  salt: 'نمک',
  trans_fatty_acids: 'ترانس',
  product_description: 'توضیح',
  total_fat: 'چربی کل',
  saturated_fat: 'چربی اشباع',
  unsaturated_fat: 'چربی غیراشباع',
  trans_fat: 'چربی ترانس',
  cal_fat: 'کالری از چربی',
  protein: 'پروتئین',
  carbohydrate: 'کربوهیدرات',
  sugar_ext: 'قند (جدول کامل)',
  fiber: 'فیبر',
  sodium: 'سدیم',
  salt_ext: 'نمک (جدول کامل)',
  cholesterol: 'کلسترول',
  per_ext: 'مبنا (جدول کامل)',
  calorie_ext: 'کالری (جدول کامل)',
};

export const EXTRA_FIELDS = [
  'product_description', 'total_fat', 'saturated_fat', 'unsaturated_fat', 'trans_fat', 'cal_fat',
  'protein', 'carbohydrate', 'sugar_ext', 'fiber', 'sodium', 'salt_ext', 'cholesterol', 'per_ext',
  'calorie_ext',
];

// فقط همین‌ها به سرور فرستاده می‌شوند؛ منبع داده و واردکننده دست نمی‌خورند.
export const FORM_FIELDS = [
  'product_name', 'brand', 'barcode', 'cluster', 'child_cluster', 'state_of_matter',
  ...NUMBER_FIELDS, ...EXTRA_FIELDS,
];

export type Form = Record<string, string>;

export const toForm = (row: Fields): Form =>
  Object.fromEntries(FORM_FIELDS.map((k) => [k, row[k] == null ? '' : String(row[k])]));

/** همان قواعد بک‌اند (src/admin/product-checks.ts). کلید = فیلد مشکل‌دار. */
export function problems(form: Form): Record<string, string> {
  const out: Record<string, string> = {};
  if (!form.product_name.trim()) out.product_name = 'نام خالی است';
  const per = parseNumber(form.per);
  const max = per && per > 0 ? per : 1000;
  for (const key of NUMBER_FIELDS) {
    const v = parseNumber(form[key]);
    if (v === null) continue;
    if (!Number.isFinite(v)) out[key] = 'عدد نیست';
    else if (v < 0) out[key] = 'منفی است';
    else if (key === 'calorie' && v > max * 9.5) out[key] = 'برای این مقدار ممکن نیست';
    else if (key !== 'calorie' && key !== 'per' && v > max) out[key] = 'از مقدار مبنا بیشتر است';
  }
  return out;
}

export function toPayload(form: Form): Fields {
  return Object.fromEntries(
    FORM_FIELDS.map((k) => {
      if (NUMBER_FIELDS.includes(k) || k === 'state_of_matter') return [k, parseNumber(form[k])];
      const s = form[k].trim();
      return [k, s === '' && k !== 'product_name' ? null : s];
    }),
  );
}

export type Level = 'green' | 'amber' | 'red';

// [سبز تا، قرمز بالای، قرمز اگر یک وعده بیشتر از] — گرم در ۱۰۰
const SOLID: Record<string, number[]> = {
  sugar: [5, 22.5, 27], fat: [3, 17.5, 21], salt: [0.3, 1.5, 1.8], trans_fatty_acids: [0.5, 2, 2],
};
const LIQUID: Record<string, number[]> = {
  sugar: [2.5, 11.25, 13.5], fat: [1.5, 8.75, 10.5], salt: [0.3, 0.75, 0.9], trans_fatty_acids: [0.5, 2, 2],
};

// shortcut: استثنای شیر و روغن را ندارد (رنگ نهایی را سرور حساب می‌کند)، مثل اپ جمع‌آوری
export function trafficLevel(key: string, value: unknown, per: unknown, liquid: boolean): Level | null {
  const v = parseNumber(value);
  const p = parseNumber(per);
  const band = (liquid ? LIQUID : SOLID)[key];
  if (!band || v === null || !Number.isFinite(v) || !p || p <= 0) return null;
  const per100 = (v * 100) / p;
  if (p > (liquid ? 150 : 100) && v > band[2]) return 'red';
  if (per100 > band[1]) return 'red';
  return per100 > band[0] ? 'amber' : 'green';
}

const BUCKETS: Record<string, string> = {
  picture_new: 'mainpic', picture_main_info: 'images', picture_extra_info: 'extrapic',
};

/** در داده واقعی: لینک کامل، data:، لینک بدون https و نام فایلِ تنها. */
export function imageUrl(value: unknown, field: string, api: string): string | undefined {
  const s = String(value ?? '').trim();
  if (!s) return undefined;
  if (/^(https?:|data:)/.test(s)) return s;
  if (/^[\w-]+(\.[\w-]+)+\//.test(s)) return `https://${s}`;
  const bucket = BUCKETS[field] ?? 'mainpic';
  return `${api}/product/image/${bucket}/${encodeURIComponent(s)}`;
}

/** n روزِ منتهی به today (قدیمی‌ترین اول)؛ روزهای بدون ثبت صفر می‌شوند. */
export function fillDays(daily: { date: string; count: number }[], today: string, n: number) {
  const counts = new Map(daily.map((d) => [d.date, d.count]));
  const end = Date.parse(`${today}T00:00:00Z`);
  return Array.from({ length: n }, (_, i) => {
    const date = new Date(end - (n - 1 - i) * 86_400_000).toISOString().slice(0, 10);
    return { date, count: counts.get(date) ?? 0 };
  });
}

/** CSV برای اکسل (با BOM). نام‌ها را کاربر وارد می‌کند، پس فرمول خنثی می‌شود. */
export function toCsv(rows: (string | number)[][]): string {
  const cell = (v: string | number) => {
    const s = String(v);
    const safe = typeof v === 'string' && /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  return '﻿' + rows.map((r) => r.map(cell).join(',')).join('\r\n');
}
