import { OriginalVideoItem } from '../types/catalog';

function extractExtFromBlob(blob: Blob, fallback: string): string {
  const mime = blob.type.toLowerCase();
  if (mime.includes('webm')) return 'webm';
  if (mime.includes('quicktime')) return 'mov';
  if (mime.includes('mp4')) return 'mp4';
  if (mime.includes('png')) return 'png';
  if (mime.includes('webp')) return 'webp';
  if (mime.includes('jpeg') || mime.includes('jpg')) return 'jpg';

  if (blob instanceof File && blob.name.includes('.')) {
    const ext = blob.name.split('.').pop()?.toLowerCase();
    if (ext) return ext;
  }
  return fallback;
}

export async function uploadDevMediaBlob(
  id: string,
  kind: 'video' | 'thumb',
  blob: Blob
): Promise<string> {
  const ext = extractExtFromBlob(blob, kind === 'thumb' ? 'jpg' : 'mp4');
  const params = new URLSearchParams({ id, kind, ext });
  const response = await fetch(`/__ludokits-videos/upload-media?${params.toString()}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/octet-stream',
    },
    body: blob,
  });

  const data = (await response.json().catch(() => ({}))) as {
    url?: string;
    error?: string;
  };

  if (!response.ok || !data.url) {
    throw new Error(data.error ?? 'No se pudo guardar el archivo de video en el proyecto.');
  }

  return data.url;
}

export async function saveDevVideoList(videos: OriginalVideoItem[]): Promise<void> {
  const response = await fetch('/__ludokits-videos/save-list', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ videos }),
  });

  const data = (await response.json().catch(() => ({}))) as {
    ok?: boolean;
    error?: string;
  };

  if (!response.ok || !data.ok) {
    throw new Error(data.error ?? 'No se pudo actualizar la lista de videos.');
  }
}
