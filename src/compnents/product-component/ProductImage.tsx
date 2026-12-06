import { Spin } from 'antd';
import { useEffect, useState } from 'react';
import { resolveImageUrlForDisplay } from '../../utils/resolveImageUrl';

interface ProductImageProps {
  src?: string;
  alt?: string;
  className?: string;
  style?: React.CSSProperties;
  onClick?: () => void;
  onLoadError?: () => void;
  fallback?: React.ReactNode;
}

const ProductImage: React.FC<ProductImageProps> = ({
  src,
  alt,
  className,
  style,
  onClick,
  onLoadError,
  fallback = null,
}) => {
  const [displayUrl, setDisplayUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const trimmed = src?.trim();
    if (!trimmed) {
      setDisplayUrl(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setDisplayUrl(null);

    resolveImageUrlForDisplay(trimmed)
      .then((resolved) => {
        if (!cancelled) {
          setDisplayUrl(resolved);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDisplayUrl(null);
          setLoading(false);
          onLoadError?.();
        }
      });

    return () => {
      cancelled = true;
    };
  }, [src, onLoadError]);

  if (!src?.trim()) {
    return <>{fallback}</>;
  }

  if (loading) {
    return (
      <div className={className} style={{ ...style, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Spin size="small" />
      </div>
    );
  }

  if (!displayUrl) {
    return <>{fallback}</>;
  }

  return (
    <img
      src={displayUrl}
      alt={alt}
      className={className}
      style={style}
      onClick={onClick}
      onError={() => onLoadError?.()}
    />
  );
};

export default ProductImage;
