import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { fillDays, Status, toCsv } from './lib';
import { Failed, fa, STATUS_LABEL, useLoad } from './ui';

type Counted = { name: string; total: number; approved: number; incomplete: number };
type Data = {
  status: Partial<Record<Status, number>>;
  issues: Record<string, number>;
  clusters: Counted[];
  collectors: (Counted & { last: string })[];
  daily: { date: string; count: number }[];
  checkers: { name: string; total: number; approved: number }[];
  today: string;
};

const PERIODS: Array<[string, string]> = [['7', '۷ روز'], ['30', '۳۰ روز'], ['90', '۹۰ روز'], ['0', 'از ابتدا']];

const ISSUES: Array<[string, string, string]> = [
  ['impossible', 'عدد غیرممکن', 'کاربر اپ عدد غلط می‌بیند'],
  ['missing', 'تغذیه ناقص', 'کالری، قند، چربی یا نمک ندارد'],
  ['no_barcode', 'بدون بارکد', 'با اسکن پیدا نمی‌شود'],
  ['no_picture', 'بدون عکس', 'قابل تطبیق با بسته نیست'],
];

const percent = (part: number, whole: number) => (whole ? Math.floor((part * 100) / whole) : 0);
const date = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('fa-IR');
const link = (params: Record<string, string>) => `/dashboard?${new URLSearchParams(params)}`;

function download(name: string, rows: (string | number)[][]) {
  const url = URL.createObjectURL(new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8' }));
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const Meter = ({ part, whole }: { part: number; whole: number }) => (
  <span className="meter">
    <span><i style={{ width: `${percent(part, whole)}%` }} /></span>
    <b>{fa(percent(part, whole))}٪</b>
  </span>
);

export default function Stats() {
  const [params, setParams] = useSearchParams();
  const period = params.get('days') ?? '30';
  const stats = useLoad<Data>(`/admin/stats?days=${period}`);
  if (stats.error) return <Failed message={stats.error} retry={stats.reload} />;
  if (!stats.data) return <p className="notice">در حال دریافت…</p>;
  const data = stats.data;

  return (
    <div className="stats">
      <Progress status={data.status} />

      <section>
        <h2>کارهای لازم روی داده</h2>
        <div className="todo">
          {ISSUES.map(([key, label, why]) => (
            <Link key={key} to={link({ status: 'all', issue: key })} className={key === 'impossible' && data.issues[key] ? 'urgent' : ''}>
              <b>{fa(data.issues[key])}</b>
              <span>{label}</span>
              <small>{why}</small>
            </Link>
          ))}
        </div>
      </section>

      <Clusters rows={data.clusters} />

      <section>
        <div className="section-head">
          <h2>فعالیت جمع‌آوری</h2>
          <div className="chips">
            {PERIODS.map(([value, label]) => (
              <button key={value} aria-pressed={period === value} onClick={() => setParams({ days: value })}>{label}</button>
            ))}
          </div>
        </div>
        <div aria-busy={stats.loading}>
          <Daily days={fillDays(data.daily, data.today, Number(period) || 90)} />
          <Collectors rows={data.collectors} period={period} />
        </div>
      </section>

      <section>
        <h2>بررسی‌کننده‌ها (از ابتدا)</h2>
        {data.checkers.length === 0 ? <p className="notice">هنوز کسی محصولی بررسی نکرده.</p> : (
          <div className="table">
            <table>
              <thead><tr><th>نام</th><th>محصول بررسی‌شده</th><th>تأیید شده</th></tr></thead>
              <tbody>
                {data.checkers.map((c) => (
                  <tr key={c.name}>
                    <td><Link to={link({ status: 'all', monitor: c.name })}><bdi>{c.name}</bdi></Link></td>
                    <td>{fa(c.total)}</td>
                    <td>{fa(c.approved)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Progress({ status }: { status: Data['status'] }) {
  const parts: Status[] = ['APPROVED', 'SUSPENDED', 'NOT_APPROVED'];
  const total = parts.reduce((sum, s) => sum + (status[s] ?? 0), 0);
  const approved = status.APPROVED ?? 0;
  return (
    <section className="progress">
      <p>
        <strong>{fa(percent(approved, total))}٪</strong>
        <span>از {fa(total)} محصول تأیید شده است.</span>
      </p>
      <div className="stack" aria-hidden="true">
        {parts.map((s) => !!status[s] && <i key={s} className={s} style={{ flexGrow: status[s] }} />)}
      </div>
      <ul>
        {parts.map((s) => (
          <li key={s}>
            <Link to={link({ status: s })}>
              <i className={s} />
              {STATUS_LABEL[s]}
              <b>{fa(status[s] ?? 0)}</b>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

type SortKey = 'pending' | 'incomplete' | 'done';

function Clusters({ rows }: { rows: Counted[] }) {
  const [sort, setSort] = useState<SortKey>('pending');
  const [all, setAll] = useState(false);
  const value = (c: Counted) =>
    sort === 'pending' ? c.total - c.approved : sort === 'incomplete' ? c.incomplete : percent(c.approved, c.total);
  const sorted = [...rows].sort((a, b) => value(b) - value(a));
  const head = (key: SortKey, label: string) => (
    <th aria-sort={sort === key ? 'descending' : undefined}>
      <button onClick={() => setSort(key)}>{label}{sort === key && ' ▾'}</button>
    </th>
  );

  return (
    <section>
      <div className="section-head">
        <h2>پیشرفت هر دسته</h2>
        <button onClick={() => download('categories.csv', [
          ['دسته', 'کل', 'تأیید شده', 'مانده', 'تغذیه ناقص'],
          ...sorted.map((c) => [c.name || 'بدون دسته', c.total, c.approved, c.total - c.approved, c.incomplete]),
        ])}>دانلود برای اکسل</button>
      </div>
      <div className="table">
        <table>
          <thead>
            <tr><th>دسته</th><th>کل</th>{head('done', 'پیشرفت')}{head('pending', 'مانده')}{head('incomplete', 'ناقص')}<th /></tr>
          </thead>
          <tbody>
            {(all ? sorted : sorted.slice(0, 10)).map((c) => (
              <tr key={c.name}>
                <td>{c.name || 'بدون دسته'}</td>
                <td>{fa(c.total)}</td>
                <td><Meter part={c.approved} whole={c.total} /></td>
                <td>{fa(c.total - c.approved)}</td>
                <td>{fa(c.incomplete)}</td>
                <td>{c.name && c.total > c.approved && <Link to={link({ status: 'NOT_APPROVED', cluster: c.name })}>بررسی</Link>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > 10 && <button className="more" onClick={() => setAll(!all)}>{all ? 'فقط ده تای اول' : `همه‌ی ${fa(rows.length)} دسته`}</button>}
    </section>
  );
}

function Daily({ days }: { days: { date: string; count: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(...days.map((d) => d.count));
  const total = days.reduce((sum, d) => sum + d.count, 0);
  const shown = hover === null ? null : days[hover];

  return (
    <figure className="daily">
      <figcaption>
        <span>ثبت روزانه</span>
        <b>{shown ? `${date(shown.date)}: ${fa(shown.count)} محصول` : `${fa(total)} محصول در ${fa(days.length)} روز`}</b>
      </figcaption>
      {total === 0 ? <p className="notice">در این بازه کسی محصولی ثبت نکرده.</p> : (
        <>
          <small>بیشترین: {fa(max)} در روز</small>
          <div className="bars" onPointerLeave={() => setHover(null)}>
            {days.map((d, i) => (
              <span
                key={d.date}
                tabIndex={d.count ? 0 : -1}
                aria-label={`${date(d.date)}: ${d.count}`}
                onPointerEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
              >
                <i style={{ height: d.count ? `max(3px, ${(d.count * 100) / max}%)` : 0 }} />
              </span>
            ))}
          </div>
          <div className="axis"><span>{date(days[0].date)}</span><span>{date(days[days.length - 1].date)}</span></div>
        </>
      )}
    </figure>
  );
}

function Collectors({ rows, period }: { rows: Data['collectors']; period: string }) {
  if (rows.length === 0) return null;
  return (
    <>
      <div className="section-head">
        <h3>جمع‌کننده‌ها</h3>
        <button onClick={() => download(`collectors-${period === '0' ? 'all' : `${period}-days`}.csv`, [
          ['نام', 'ثبت', 'تأیید شده', 'تأیید نشده', 'تغذیه ناقص', 'آخرین ثبت'],
          ...rows.map((c) => [c.name, c.total, c.approved, c.total - c.approved, c.incomplete, date(c.last)]),
        ])}>دانلود برای اکسل</button>
      </div>
      <div className="table">
        <table>
          <thead><tr><th>نام</th><th>ثبت</th><th>تأیید شده</th><th>ناقص</th><th>آخرین ثبت</th></tr></thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.name}>
                <td><Link to={link({ status: 'all', importer: c.name })}><bdi>{c.name}</bdi></Link></td>
                <td>{fa(c.total)}</td>
                <td><Meter part={c.approved} whole={c.total} /></td>
                <td>{fa(c.incomplete)}</td>
                <td>{date(c.last)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
