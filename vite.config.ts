import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

const ALLOWED_VIDEO_EXTS = new Set(['mp4', 'mov', 'webm', 'm4v']);
const ALLOWED_IMAGE_EXTS = new Set(['jpg', 'jpeg', 'png', 'webp']);
const MAX_MEDIA_BYTES = 150 * 1024 * 1024; // 150 MB

function sanitizeSlug(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `video-${Date.now()}`;
}

function formatPedagogicalVideosTs(videos: unknown[]): string {
  const serialized = JSON.stringify(videos, null, 2);
  return `import { OriginalVideoItem } from '../types/catalog';

/**
 * Galería de videos originales de LudoKits incluidos en la publicación.
 * Los videos subidos desde el espacio de edición se guardan en /public/videos/
 * y se registran automáticamente aquí para aparecer al publicar.
 */
export const ORIGINAL_VIDEOS: OriginalVideoItem[] = ${serialized};
`;
}

function ludokitsDevVideoPlugin(): Plugin {
  const rootDir = import.meta.dirname;
  const publicVideosDir = path.resolve(rootDir, 'public/videos');
  const dataFilePath = path.resolve(rootDir, 'src/data/pedagogicalVideos.ts');

  return {
    name: 'ludokits-dev-video-persistence',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const rawUrl = req.url ?? '';
        if (!rawUrl.startsWith('/__ludokits-videos/')) {
          return next();
        }

        const parsedUrl = new URL(rawUrl, 'http://localhost');
        const pathname = parsedUrl.pathname;

        const sendJson = (status: number, data: unknown) => {
          res.statusCode = status;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify(data));
        };

        const readBodyBuffer = (limitBytes: number): Promise<Buffer> =>
          new Promise((resolve, reject) => {
            const chunks: Buffer[] = [];
            let total = 0;
            req.on('data', (chunk: Buffer) => {
              total += chunk.length;
              if (total > limitBytes) {
                reject(new Error('El archivo supera el tamaño máximo permitido (150 MB).'));
                req.destroy();
                return;
              }
              chunks.push(chunk);
            });
            req.on('end', () => resolve(Buffer.concat(chunks)));
            req.on('error', reject);
          });

        try {
          if (req.method === 'POST' && pathname === '/__ludokits-videos/upload-media') {
            const kind = parsedUrl.searchParams.get('kind') === 'thumb' ? 'thumb' : 'video';
            const rawExt = (parsedUrl.searchParams.get('ext') ?? '').toLowerCase().replace(/^\./, '');
            const allowedSet = kind === 'thumb' ? ALLOWED_IMAGE_EXTS : ALLOWED_VIDEO_EXTS;
            const ext = allowedSet.has(rawExt) ? rawExt : kind === 'thumb' ? 'jpg' : 'mp4';
            const safeId = sanitizeSlug(parsedUrl.searchParams.get('id') ?? 'ludokits');
            const suffix = kind === 'thumb' ? `-thumb-${Date.now()}` : `-${Date.now()}`;
            const fileName = `${safeId}${suffix}.${ext}`;

            const buffer = await readBodyBuffer(MAX_MEDIA_BYTES);
            if (buffer.length === 0) {
              return sendJson(400, {error: 'El archivo recibido está vacío.'});
            }

            fs.mkdirSync(publicVideosDir, {recursive: true});
            const destPath = path.resolve(publicVideosDir, fileName);
            if (!destPath.startsWith(publicVideosDir + path.sep)) {
              return sendJson(400, {error: 'Ruta de archivo inválida.'});
            }

            fs.writeFileSync(destPath, buffer);
            return sendJson(200, {url: `/videos/${fileName}`});
          }

          if (req.method === 'POST' && pathname === '/__ludokits-videos/save-list') {
            const buffer = await readBodyBuffer(2 * 1024 * 1024);
            const payload = JSON.parse(buffer.toString('utf-8')) as {videos?: unknown[]};
            if (!Array.isArray(payload.videos)) {
              return sendJson(400, {error: 'Formato de lista de videos inválido.'});
            }

            fs.writeFileSync(dataFilePath, formatPedagogicalVideosTs(payload.videos), 'utf-8');

            // Remove unreferenced local files under public/videos (never README.md)
            if (fs.existsSync(publicVideosDir)) {
              const referenced = new Set<string>();
              for (const entry of payload.videos) {
                if (entry && typeof entry === 'object') {
                  const v = entry as {videoUrl?: unknown; thumbnailUrl?: unknown};
                  if (typeof v.videoUrl === 'string' && v.videoUrl.startsWith('/videos/')) {
                    referenced.add(path.basename(v.videoUrl.split('?')[0]));
                  }
                  if (typeof v.thumbnailUrl === 'string' && v.thumbnailUrl.startsWith('/videos/')) {
                    referenced.add(path.basename(v.thumbnailUrl.split('?')[0]));
                  }
                }
              }

              for (const file of fs.readdirSync(publicVideosDir)) {
                if (file === 'README.md' || file.startsWith('.')) continue;
                if (!referenced.has(file)) {
                  const full = path.resolve(publicVideosDir, file);
                  if (full.startsWith(publicVideosDir + path.sep) && fs.statSync(full).isFile()) {
                    fs.unlinkSync(full);
                  }
                }
              }
            }

            return sendJson(200, {ok: true});
          }

          return sendJson(404, {error: 'Ruta no encontrada.'});
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Error guardando video en el proyecto.';
          return sendJson(500, {error: message});
        }
      });
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      ludokitsDevVideoPlugin(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
