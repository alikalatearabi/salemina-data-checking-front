import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, ApiError } from './api';
import { EXTRA_FIELDS, Form, LABELS, Level, Product, problems, toForm, toPayload, trafficLevel } from './lib';
import { apiQuery } from './Products';
import { Failed, fa, picturesOf, StatusBadge, useLoad } from './ui';

const LEVEL_LABEL: Record<Level, string> = { green: 'کم', amber: 'متوسط', red: 'زیاد' };
const NUTRIENTS = ['sugar', 'fat', 'salt', 'trans_fatty_acids'];

export default function Review() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const product = useLoad<Product>(`/admin/products/${id}`);
  if (product.error) return <Failed message={product.error} retry={product.reload} />;
  // تا رسیدن محصول تازه، فرم قبلی را نشان نده
  if (!product.data || String(product.data.id) !== id) return <p className="notice">در حال دریافت…</p>;
  return <Editor key={id} product={product.data} params={params} reload={product.reload} />;
}

function Editor({ product, params, reload }: { product: Product; params: URLSearchParams; reload: () => void }) {
  const navigate = useNavigate();
  // محصول معلق: فرم از ویرایش پر می‌شود و مقدار فعلی کنارش می‌آید
  const pending = product.status === 'SUSPENDED' ? product.edit : null;
  const [initial, setInitial] = useState(() => toForm(pending ?? product));
  const [form, setForm] = useState<Form>(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; bad?: boolean } | null>(null);
  const original = toForm(product);
  const errors = problems(form);
  const valid = Object.keys(errors).length === 0;
  const dirty = Object.keys(form).some((k) => form[k] !== initial[k]);
  const liquid = form.state_of_matter === '0';

  const pictures = picturesOf(pending ?? product);
  const [picture, setPicture] = useState(0);
  const [zoomed, setZoomed] = useState(false);

  const clusters = useLoad<{ clusters: string[] }>('/admin/distinct-clusters');
  const children = useLoad<{ childClusters: string[] }>(
    form.cluster ? `/admin/distinct-child-clusters?cluster=${encodeURIComponent(form.cluster)}` : null,
  );
  const queue = useLoad<{ totalProducts: number }>(`/admin/products?${apiQuery(params, { limit: '1', include_edit: 'false' })}`);

  const set = (key: string, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setMessage(null);
  };

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener('beforeunload', warn);
    return () => removeEventListener('beforeunload', warn);
  }, [dirty]);

  const leaveOk = () => !dirty || confirm('تغییرات ذخیره نشده. بدون ذخیره رد شوم؟');

  const goNext = async () => {
    const res = await api(`/admin/products?${apiQuery(params, { limit: '1', after_id: String(product.id), include_edit: 'false' })}`);
    const next = res.data[0];
    navigate(next ? `/review/${next.id}?${params}` : `/dashboard?${params}`);
  };

  const run = async (action: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    try {
      await action();
    } catch (e) {
      setMessage({ text: (e as ApiError).message, bad: true });
    }
    setBusy(false);
  };

  const approve = () => run(async () => {
    await api(`/admin/products/${product.id}/approve`, { method: 'POST', body: toPayload(form) });
    await goNext();
  });
  const save = () => run(async () => {
    await api(`/admin/products/${product.id}`, { method: 'PUT', body: toPayload(form) });
    setInitial(form);
    setMessage({ text: 'ذخیره شد.' });
    reload();
  });
  const reject = () => run(async () => {
    if (!confirm('ویرایش پیشنهادی حذف شود و داده‌ی فعلی بماند؟')) return;
    await api(`/admin/products/${product.id}/reject-edit`, { method: 'POST' });
    await goNext();
  });
  const skip = () => { if (leaveOk()) run(goNext); };

  // Ctrl+Enter = تأیید و بعدی
  const approveRef = useRef(approve);
  approveRef.current = () => (valid ? approve() : Promise.resolve());
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) approveRef.current();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);

  const field = (key: string, props: { numeric?: boolean; list?: string; ltr?: boolean } = {}) => {
    const changed = pending && form[key] !== original[key];
    const level = NUTRIENTS.includes(key) ? trafficLevel(key, form[key], form.per, liquid) : null;
    return (
      <label key={key} className={`field ${errors[key] ? 'invalid' : ''} ${level ?? ''}`}>
        <span>
          {LABELS[key]}
          {level && <em>{LEVEL_LABEL[level]}</em>}
        </span>
        <input
          value={form[key]}
          list={props.list}
          inputMode={props.numeric ? 'decimal' : undefined}
          dir={props.numeric || props.ltr ? 'ltr' : 'auto'}
          aria-invalid={!!errors[key]}
          onChange={(e) => set(key, e.target.value)}
        />
        {errors[key] && <small className="error">{errors[key]}</small>}
        {changed && (
          <small className="was">
            فعلی: <bdi>{original[key] || 'خالی'}</bdi>
            <button type="button" onClick={() => set(key, original[key])}>برگردان</button>
          </small>
        )}
      </label>
    );
  };

  const shown = pictures[picture];

  return (
    <div className="review">
      <div className="review-head">
        <Link to={`/dashboard?${params}`} onClick={(e) => { if (!leaveOk()) e.preventDefault(); }}>بازگشت به فهرست</Link>
        <StatusBadge status={product.status} />
        <span>{queue.data && `${fa(queue.data.totalProducts)} محصول در این صف`}</span>
      </div>

      <section className="photos" aria-label="عکس‌ها">
        <div className={`stage ${zoomed ? 'zoomed' : ''}`}>
          {shown
            ? <img src={shown.src} alt={shown.label} onClick={() => setZoomed(!zoomed)} />
            : <p>این محصول عکس ندارد.</p>}
        </div>
        <div className="strip">
          {pictures.map((p, i) => (
            <button key={p.key} aria-pressed={i === picture} onClick={() => { setPicture(i); setZoomed(false); }}>
              <img src={p.src} alt="" />
              {p.label}
            </button>
          ))}
        </div>
      </section>

      <form className="sheet" onSubmit={(e) => e.preventDefault()}>
        {pending && <p className="banner">کسی برای این محصول تغییری پیشنهاد داده. فیلدهای فرق‌دار، مقدار فعلی را زیر خود نشان می‌دهند.</p>}

        <div className="grid">
          <div className="wide">{field('product_name')}</div>
          {field('brand')}
          {field('barcode', { ltr: true })}
          {field('cluster', { list: 'clusters' })}
          {field('child_cluster', { list: 'children' })}
        </div>
        <datalist id="clusters">{clusters.data?.clusters.map((c) => <option key={c} value={c} />)}</datalist>
        <datalist id="children">{children.data?.childClusters.map((c) => <option key={c} value={c} />)}</datalist>

        <fieldset className="kind">
          <legend>نوع</legend>
          {[['1', 'خوراکی (گرم)'], ['0', 'نوشیدنی (میلی‌لیتر)'], ['', 'نامشخص']].map(([value, label]) => (
            <label key={value}>
              <input type="radio" name="kind" checked={form.state_of_matter === value} onChange={() => set('state_of_matter', value)} />
              {label}
            </label>
          ))}
        </fieldset>

        <h2>ارزش غذایی</h2>
        <div className="grid">
          {field('per', { numeric: true })}
          {field('calorie', { numeric: true })}
          {NUTRIENTS.map((k) => field(k, { numeric: true }))}
        </div>

        <details open={!!pending && EXTRA_FIELDS.some((k) => form[k] !== original[k])}>
          <summary>جدول کامل و توضیح</summary>
          <div className="grid">{EXTRA_FIELDS.map((k) => field(k))}</div>
        </details>

        <dl className="meta">
          <div><dt>واردکننده</dt><dd>{product.importer || '—'}</dd></div>
          <div><dt>آخرین بررسی‌کننده</dt><dd>{product.monitor || '—'}</dd></div>
          <div><dt>ثبت</dt><dd>{new Date(product.createdAt).toLocaleDateString('fa-IR')}</dd></div>
        </dl>
      </form>

      <div className="actions">
        <p role="status" className={message?.bad || !valid ? 'error' : ''}>
          {message?.text ?? (!valid ? 'اول عددهای قرمز را درست کنید.' : dirty ? 'تغییرات ذخیره نشده.' : '')}
        </p>
        <button onClick={skip} disabled={busy}>رد شدن</button>
        {pending && <button className="danger" onClick={reject} disabled={busy}>رد ویرایش</button>}
        <button onClick={save} disabled={busy || !valid || !dirty}>ذخیره</button>
        <button className="primary" onClick={approve} disabled={busy || !valid} title="Ctrl+Enter">تأیید و بعدی</button>
      </div>
    </div>
  );
}
