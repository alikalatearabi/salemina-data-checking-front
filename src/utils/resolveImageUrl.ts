const convertedCache = new Map<string, string>();

export function isHeicUrl(url: string): boolean {
  try {
    const pathname = new URL(url).pathname.toLowerCase();
    return pathname.endsWith('.heic') || pathname.endsWith('.heif');
  } catch {
    return /\.heic($|\?)/i.test(url) || /\.heif($|\?)/i.test(url);
  }
}

function hasNonAscii(text: string): boolean {
  return /[^\u0020-\u007E]/.test(text);
}

export function unicodeToMinioKey(name: string): string {
  return Array.from(name)
    .map((char) => {
      const bytes = new TextEncoder().encode(char);
      return String.fromCharCode(...bytes);
    })
    .join('');
}

export function buildMojibakeUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    const segments = parsed.pathname.split('/').filter(Boolean);
    const filename = decodeURIComponent(segments[segments.length - 1] || '');

    if (!hasNonAscii(filename)) {
      return null;
    }

    const minioFilename = unicodeToMinioKey(filename);
    const bucket = segments[0];
    parsed.pathname = `/${bucket}/${encodeURIComponent(minioFilename).replace(/%2F/g, '/')}`;
    return parsed.toString();
  } catch {
    return null;
  }
}

async function urlExists(url: string): Promise<boolean> {
  try {
    const response = await fetch(url, { method: 'HEAD' });
    return response.ok;
  } catch {
    return false;
  }
}

async function resolveSourceUrl(url: string): Promise<string> {
  if (await urlExists(url)) {
    return url;
  }

  const fallbackUrl = buildMojibakeUrl(url);
  if (fallbackUrl && (await urlExists(fallbackUrl))) {
    return fallbackUrl;
  }

  return url;
}

async function getHeic2any() {
  const mod = await import('heic2any');
  return mod.default;
}

export async function resolveDisplayImageUrl(url: string): Promise<string> {
  const trimmed = url.trim();
  if (!trimmed) {
    return trimmed;
  }

  const sourceUrl = await resolveSourceUrl(trimmed);

  if (!isHeicUrl(sourceUrl)) {
    return sourceUrl;
  }

  const cached = convertedCache.get(sourceUrl);
  if (cached) {
    return cached;
  }

  const response = await fetch(sourceUrl);
  if (!response.ok) {
    throw new Error(`Failed to fetch image: ${response.status}`);
  }

  const blob = await response.blob();
  const heic2any = await getHeic2any();
  const result = await heic2any({
    blob,
    toType: 'image/jpeg',
    quality: 0.85,
  });

  const convertedBlob = Array.isArray(result) ? result[0] : result;
  const objectUrl = URL.createObjectURL(convertedBlob);
  convertedCache.set(sourceUrl, objectUrl);
  return objectUrl;
}

export async function resolveImageUrlForDisplay(url: string): Promise<string> {
  const trimmed = url.trim();
  if (!trimmed) {
    return trimmed;
  }

  if (isHeicUrl(trimmed)) {
    return resolveDisplayImageUrl(trimmed);
  }

  return resolveSourceUrl(trimmed);
}
