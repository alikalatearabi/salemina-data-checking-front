import { useEffect, useState } from 'react';
import { api, API, ApiError } from './api';
import { Fields, imageUrl, Status, trafficLevel } from './lib';

export const fa = (n: number) => n.toLocaleString('fa-IR');

export const STATUS_LABEL: Record<Status, string> = {
  NOT_APPROVED: 'در انتظار بررسی',
  SUSPENDED: 'ویرایش معلق',
  APPROVED: 'تأیید شده',
};

export const StatusBadge = ({ status }: { status: Status }) => (
  <span className={`badge ${status}`}>{STATUS_LABEL[status]}</span>
);

export const PICTURES: Array<[string, string]> = [
  ['picture_main_info', 'جدول تغذیه'],
  ['picture_new', 'روی بسته'],
  ['picture_extra_info', 'اطلاعات بیشتر'],
  ['picture_old', 'عکس قدیمی'],
];

export const picturesOf = (row: Fields) =>
  PICTURES.flatMap(([key, label]) => {
    const src = imageUrl(row[key], key, API);
    return src ? [{ key, label, src }] : [];
  });

export function Thumb({ product }: { product: Fields }) {
  const pics = picturesOf(product);
  const src = (pics.find((p) => p.key === 'picture_new') ?? pics.find((p) => p.key === 'picture_old') ?? pics[0])?.src;
  const [broken, setBroken] = useState(false);
  return src && !broken
    ? <img className="thumb" src={src} alt="" loading="lazy" onError={() => setBroken(true)} />
    : <span className="thumb empty">بدون عکس</span>;
}

/** چهار چراغ فهرست: قند، چربی، نمک، ترانس */
export function Lights({ product }: { product: Fields }) {
  const items: Array<[string, string]> = [['sugar', 'قند'], ['fat', 'چربی'], ['salt', 'نمک'], ['trans_fatty_acids', 'ترانس']];
  return (
    <span className="lights">
      {items.map(([key, label]) => {
        const level = trafficLevel(key, product[key], product.per, product.state_of_matter === 0);
        const value = product[key];
        return (
          <span key={key} className={`light ${level ?? 'none'}`}>
            <small>{label}</small>
            {value == null ? '؟' : fa(value)}
          </span>
        );
      })}
    </span>
  );
}

export function useLoad<T = any>(path: string | null) {
  const [state, setState] = useState<{ data?: T; error?: string; loading: boolean }>({ loading: !!path });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!path) return setState({ loading: false });
    let stale = false;
    setState((s) => ({ data: s.data, loading: true }));
    api<T>(path)
      .then((data) => !stale && setState({ data, loading: false }))
      .catch((e: ApiError) => !stale && setState({ error: e.message, loading: false }));
    return () => { stale = true; };
  }, [path, attempt]);
  return { ...state, reload: () => setAttempt((a) => a + 1) };
}

export const Failed = ({ message, retry }: { message: string; retry: () => void }) => (
  <div className="notice" role="alert">
    <p>{message}</p>
    <button onClick={retry}>تلاش دوباره</button>
  </div>
);
