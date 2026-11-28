import { Product, ProductCmsData } from '../types/catalog';

export const EMPTY_PRODUCT_CMS_DATA: ProductCmsData = {
  overrides: {},
  customProducts: [],
  hiddenIds: [],
};

export function mergeCatalogProducts(
  baseProducts: Product[],
  cmsData: ProductCmsData,
  options: { includeDrafts?: boolean } = {}
): Product[] {
  const hiddenSet = new Set(cmsData.hiddenIds ?? []);

  const mergedBase: Product[] = baseProducts.map((base) => {
    const override = cmsData.overrides?.[base.id];
    const isHidden = hiddenSet.has(base.id);
    const status =
      override?.status ?? (isHidden ? 'draft' : 'published');

    return {
      ...base,
      ...override,
      id: base.id,
      status,
    };
  });

  const customList: Product[] = (cmsData.customProducts ?? []).map((item) => ({
    ...item,
    isCustom: true,
    status: hiddenSet.has(item.id) ? 'draft' : item.status ?? 'published',
  }));

  const combined = [...customList, ...mergedBase];

  if (options.includeDrafts) {
    return combined;
  }

  return combined.filter((p) => p.status !== 'draft');
}

export function isValidSafeMediaUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//') && !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
