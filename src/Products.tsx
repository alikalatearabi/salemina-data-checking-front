import { FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Product } from './lib';
import { Failed, fa, Lights, StatusBadge, Thumb, useLoad } from './ui';

const TABS: Array<[string, string]> = [
  ['NOT_APPROVED', 'در انتظار بررسی'],
  ['SUSPENDED', 'ویرایش‌های معلق'],
  ['APPROVED', 'تأیید شده'],
  ['all', 'همه'],
];

const ISSUES: Array<[string, string]> = [
  ['', 'همه'],
  ['impossible', 'عدد غیرممکن'],
  ['missing', 'تغذیه ناقص'],
  ['no_barcode', 'بدون بارکد'],
  ['no_picture', 'بدون عکس'],
];

const LIMIT = 20;

/** فیلترهای نشانی صفحه → پارامترهای API. صفحه‌ی بررسی هم از همین استفاده می‌کند. */
export function apiQuery(params: URLSearchParams, extra: Record<string, string> = {}) {
  const q = new URLSearchParams(params);
  const status = q.get('status') ?? 'NOT_APPROVED';
  if (status === 'all') q.delete('status');
  else q.set('status', status);
  for (const [k, v] of Object.entries(extra)) q.set(k, v);
  return q.toString();
}

export default function Products() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const page = Number(params.get('page')) || 1;
  const status = params.get('status') ?? 'NOT_APPROVED';
  const issue = params.get('issue') ?? '';

  const list = useLoad<{ data: Product[]; totalProducts: number; totalPages: number }>(
    `/admin/products?${apiQuery(params, { limit: String(LIMIT), page: String(page) })}`,
  );
  const clusters = useLoad<{ clusters: string[] }>('/admin/distinct-clusters');

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next);
  };

  const search = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    set('q', String(new FormData(e.currentTarget).get('q') ?? '').trim());
  };

  const keep = new URLSearchParams(params);
  keep.delete('page');
  const reviewLink = (id: number) => `/review/${id}?${keep}`;
  const rows = list.data?.data ?? [];

  return (
    <>
      <div className="tabs" role="tablist">
        {TABS.map(([value, label]) => (
          <button key={value} role="tab" aria-selected={status === value} onClick={() => set('status', value)}>
            {label}
          </button>
        ))}
      </div>

      <div className="toolbar">
        <form onSubmit={search} role="search">
          <input key={params.get('q') ?? ''} name="q" defaultValue={params.get('q') ?? ''} placeholder="نام، برند یا بارکد" aria-label="جست‌وجو" />
          <button>جست‌وجو</button>
        </form>
        <select value={params.get('cluster') ?? ''} onChange={(e) => set('cluster', e.target.value)} aria-label="دسته">
          <option value="">همه‌ی دسته‌ها</option>
          {clusters.data?.clusters.map((c) => <option key={c}>{c}</option>)}
        </select>
        <div className="chips">
          {(['importer', 'monitor'] as const).map((key) => params.get(key) && (
            <button key={key} aria-pressed onClick={() => set(key, '')} title="حذف این فیلتر">
              {key === 'importer' ? 'واردکننده' : 'بررسی‌کننده'}: <bdi>{params.get(key)}</bdi> ✕
            </button>
          ))}
          {ISSUES.map(([value, label]) => (
            <button key={value} aria-pressed={issue === value} onClick={() => set('issue', value)}>{label}</button>
          ))}
        </div>
      </div>

      {list.error ? <Failed message={list.error} retry={list.reload} /> : (
        <>
          <div className="summary">
            <strong>{list.data ? `${fa(list.data.totalProducts)} محصول` : 'در حال دریافت…'}</strong>
            {rows[0] && (
              <button className="primary" onClick={() => navigate(reviewLink(rows[0].id))}>شروع بررسی</button>
            )}
          </div>

          {list.data && rows.length === 0 && (
            <div className="notice">
              <p>محصولی با این فیلترها نیست.</p>
              <button onClick={() => setParams({})}>پاک کردن فیلترها</button>
            </div>
          )}

          <ul className="rows" aria-busy={list.loading}>
            {rows.map((p) => (
              <li key={p.id}>
                <Link to={reviewLink(p.id)}>
                  <Thumb product={p} />
                  <span className="name">
                    <b>{p.product_name || 'بدون نام'}</b>
                    <small>
                      {p.brand || 'بدون برند'}
                      <bdi dir="ltr">{p.barcode || 'بدون بارکد'}</bdi>
                    </small>
                  </span>
                  <Lights product={p} />
                  <StatusBadge status={p.status} />
                </Link>
              </li>
            ))}
          </ul>

          {(list.data?.totalPages ?? 0) > 1 && (
            <div className="pager">
              <button disabled={page <= 1} onClick={() => set('page', String(page - 1))}>قبلی</button>
              <span>صفحه‌ی {fa(page)} از {fa(list.data!.totalPages)}</span>
              <button disabled={page >= list.data!.totalPages} onClick={() => set('page', String(page + 1))}>بعدی</button>
            </div>
          )}
        </>
      )}
    </>
  );
}
