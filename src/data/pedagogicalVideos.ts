import { OriginalVideoItem } from '../types/catalog';

/**
 * Galería de videos originales de LudoKits.
 *
 * Se inicia vacía a propósito (sin videos de muestra ni de stock).
 * Puedes incorporar tus videos de dos formas sin cambiar el diseño:
 *
 * 1. Directamente desde la página: haz clic en "Subir video" en la sección
 *    Videoteca para cargar archivos .mp4, .mov o .webm desde tu computador o celular.
 *
 * 2. De forma permanente en el proyecto:
 *    - Guarda tus archivos en /public/videos/ (ej: /public/videos/mi-video.mp4)
 *    - Opcionalmente guarda la miniatura en /public/videos/ (ej: /public/videos/mi-miniatura.jpg)
 *    - Agrega cada video en el arreglo ORIGINAL_VIDEOS siguiendo este modelo:
 *
 *    {
 *      id: 'video-01',
 *      title: 'Exploración sensorial con Kit LudoBaby',
 *      summary: 'Cómo acompañar los primeros minutos de juego libre en casa.',
 *      categoryId: 'bebes-estimulacion-sensorial',
 *      stageLabel: 'Desde los 3 meses',
 *      aspectRatio: '9:16',
 *      durationLabel: '0:38',
 *      videoUrl: '/videos/ludobaby-vertical.mp4',
 *      thumbnailUrl: '/videos/ludobaby-poster.jpg',
 *      relatedProductCodes: ['LK24'],
 *      sourceType: 'static',
 *      createdAt: 1,
 *    },
 */
export const ORIGINAL_VIDEOS: OriginalVideoItem[] = [];
