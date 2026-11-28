export type CategoryId =
  | 'bebes-estimulacion-sensorial'
  | 'motricidad-fina-coordinacion'
  | 'pensamiento-logico-atencion'
  | 'construccion-imaginacion'
  | 'lenguaje-letras-aprendizaje'
  | 'acompanamiento-terapeutico'
  | 'complementos-empaques';

export interface CategoryInfo {
  id: CategoryId;
  name: string;
  shortName: string;
  keyword: string;
  description: string;
  pedagogicalFocus: string;
  accentTone: 'sand' | 'sage' | 'blue' | 'amber' | 'lavender' | 'teal' | 'cream';
}

export interface PriceVariant {
  label: string;
  price: number;
}

export interface Product {
  id: string;
  code: string;
  name: string;
  category: CategoryId;
  price: number;
  priceVariants?: PriceVariant[];
  recommendedAge?: string;
  pedagogicalIntent: string;
  skills: string[];
  benefits: string[];
  contents?: string[];
  variantsLabel?: string;
  variants?: string[];
  safetyNotice?: string;
  isTherapeutic?: boolean;
  isFeaturedKit?: boolean;
  image: string;
  gallery?: string[];
  imageAlt: string;
}

export interface InquiryItem {
  key: string;
  product: Product;
  quantity: number;
  selectedVariant?: string;
  selectedPriceVariant?: PriceVariant;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface PedagogicalTip {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  categoryId: CategoryId;
  stageLabel: string;
  readingTime: string;
  image: string;
  imageAlt: string;
  introduction: string;
  practicalSteps: {
    heading: string;
    detail: string;
  }[];
  closingNote: string;
  relatedProductCodes: string[];
}

export type VideoAspectRatio = 'auto' | '9:16' | '4:5' | '1:1' | '16:9';

export type VideoSourceType = 'static' | 'local-file' | 'external-url';

export interface OriginalVideoItem {
  id: string;
  title: string;
  summary: string;
  categoryId: CategoryId;
  stageLabel: string;
  aspectRatio: VideoAspectRatio;
  intrinsicWidth?: number;
  intrinsicHeight?: number;
  durationSeconds?: number;
  durationLabel?: string;
  /** Static file path (/videos/...) or external URL (.mp4, YouTube, Vimeo) */
  videoUrl?: string;
  /** Optional custom cover image path (/videos/...) or image URL */
  thumbnailUrl?: string;
  thumbnailAlt?: string;
  relatedTipId?: string;
  relatedProductCodes: string[];
  sourceType: VideoSourceType;
  createdAt: number;
}


