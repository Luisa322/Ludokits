import {
  OriginalVideoItem,
  Product,
  ProductCmsData,
} from '../types/catalog';

export interface CmsAuthStatus {
  isConfigured: boolean;
  usesEnvPasscode: boolean;
  authenticated: boolean;
  ownerEmail: string;
  adminEmail: string | null;
}

export interface CmsPublicPayload {
  videos: OriginalVideoItem[];
  products: ProductCmsData;
}

export interface CmsLoginResponse {
  token: string;
  expiresAt: number;
  email: string;
}

async function parseJsonOrThrow<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => ({}))) as {
    error?: string;
  } & T;
  if (!response.ok) {
    throw new Error(payload.error || 'No pudimos completar la solicitud en el CMS.');
  }
  return payload;
}

function authHeaders(token: string | null): Record<string, string> {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function fetchCmsAuthStatus(
  token: string | null
): Promise<CmsAuthStatus> {
  const res = await fetch('/api/cms/auth/status', {
    headers: authHeaders(token),
  });
  return parseJsonOrThrow<CmsAuthStatus>(res);
}

export async function setupAdminAccount(
  email: string,
  password: string
): Promise<CmsLoginResponse> {
  const res = await fetch('/api/cms/auth/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  return parseJsonOrThrow<CmsLoginResponse>(res);
}

export async function loginAdminAccount(
  email: string,
  password: string
): Promise<CmsLoginResponse> {
  const res = await fetch('/api/cms/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  return parseJsonOrThrow<CmsLoginResponse>(res);
}

export async function changeAdminPassword(
  token: string,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const res = await fetch('/api/cms/auth/change-password', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(token),
    },
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  await parseJsonOrThrow<{ ok: boolean }>(res);
}

export async function fetchCmsPublicState(): Promise<CmsPublicPayload> {
  const res = await fetch('/api/cms/public');
  return parseJsonOrThrow<CmsPublicPayload>(res);
}

export async function fetchCmsAdminState(
  token: string
): Promise<CmsPublicPayload> {
  const res = await fetch('/api/cms/admin/state', {
    headers: authHeaders(token),
  });
  return parseJsonOrThrow<CmsPublicPayload>(res);
}

export async function uploadCmsMedia(
  token: string,
  blob: Blob,
  kind: 'video' | 'image',
  filenameHint?: string
): Promise<string> {
  const extMatch = filenameHint?.match(/\.[a-z0-9]+$/i);
  const fallbackMime =
    kind === 'image' ? 'image/jpeg' : 'video/mp4';
  const contentType = blob.type || fallbackMime;

  const res = await fetch('/api/cms/upload', {
    method: 'POST',
    headers: {
      ...authHeaders(token),
      'Content-Type': contentType,
      'X-Media-Kind': kind,
      ...(extMatch ? { 'X-File-Ext': extMatch[0].toLowerCase() } : {}),
    },
    body: blob,
  });

  const data = await parseJsonOrThrow<{ url: string }>(res);
  return data.url;
}

export async function createCmsVideo(
  token: string,
  video: Omit<OriginalVideoItem, 'id' | 'createdAt'> & { id?: string }
): Promise<OriginalVideoItem> {
  const res = await fetch('/api/cms/videos', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(token),
    },
    body: JSON.stringify(video),
  });
  const data = await parseJsonOrThrow<{ video: OriginalVideoItem }>(res);
  return data.video;
}

export async function updateCmsVideo(
  token: string,
  id: string,
  video: Partial<OriginalVideoItem>
): Promise<OriginalVideoItem> {
  const res = await fetch(`/api/cms/videos/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(token),
    },
    body: JSON.stringify(video),
  });
  const data = await parseJsonOrThrow<{ video: OriginalVideoItem }>(res);
  return data.video;
}

export async function deleteCmsVideo(token: string, id: string): Promise<void> {
  const res = await fetch(`/api/cms/videos/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  await parseJsonOrThrow<{ ok: boolean }>(res);
}

export async function reorderCmsVideos(
  token: string,
  orderedIds: string[]
): Promise<OriginalVideoItem[]> {
  const res = await fetch('/api/cms/videos/reorder', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(token),
    },
    body: JSON.stringify({ orderedIds }),
  });
  const data = await parseJsonOrThrow<{ videos: OriginalVideoItem[] }>(res);
  return data.videos;
}

export async function createCmsProduct(
  token: string,
  product: Omit<Product, 'id'>
): Promise<{ product: Product; products: ProductCmsData }> {
  const res = await fetch('/api/cms/products', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(token),
    },
    body: JSON.stringify(product),
  });
  return parseJsonOrThrow<{ product: Product; products: ProductCmsData }>(res);
}

export async function updateCmsProduct(
  token: string,
  id: string,
  updates: Partial<Product>
): Promise<ProductCmsData> {
  const res = await fetch(`/api/cms/products/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(token),
    },
    body: JSON.stringify(updates),
  });
  const data = await parseJsonOrThrow<{ products: ProductCmsData }>(res);
  return data.products;
}

export async function deleteOrRestoreCmsProduct(
  token: string,
  id: string,
  mode: 'hide' | 'restore' = 'hide'
): Promise<ProductCmsData> {
  const query = mode === 'restore' ? '?mode=restore' : '';
  const res = await fetch(`/api/cms/products/${encodeURIComponent(id)}${query}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  const data = await parseJsonOrThrow<{ products: ProductCmsData }>(res);
  return data.products;
}
