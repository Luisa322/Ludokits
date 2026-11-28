import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { Image as ImageIcon, Plus, Trash2, Upload, X } from 'lucide-react';
import { CATEGORIES } from '../data/catalog';
import {
  CategoryId,
  CmsPublishStatus,
  PriceVariant,
  Product,
} from '../types/catalog';
import { uploadCmsMedia } from '../utils/cmsApi';
import { isValidSafeMediaUrl } from '../utils/cmsProducts';
import { ProductImage } from './ProductImage';

interface ProductCmsModalProps {
  isOpen: boolean;
  editingProduct: Product | null;
  authToken: string;
  onClose: () => void;
  onSaveProduct: (
    payload: Omit<Product, 'id'>,
    existingId?: string
  ) => Promise<void>;
}

function linesToArray(text: string): string[] {
  return text
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function ProductCmsModal({
  isOpen,
  editingProduct,
  authToken,
  onClose,
  onSaveProduct,
}: ProductCmsModalProps) {
  const isEditing = Boolean(editingProduct);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<CategoryId>(
    'bebes-estimulacion-sensorial'
  );
  const [price, setPrice] = useState('');
  const [recommendedAge, setRecommendedAge] = useState('');
  const [pedagogicalIntent, setPedagogicalIntent] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [benefitsText, setBenefitsText] = useState('');
  const [contentsText, setContentsText] = useState('');
  const [variantsLabel, setVariantsLabel] = useState('');
  const [variantsText, setVariantsText] = useState('');
  const [priceVariants, setPriceVariants] = useState<PriceVariant[]>([]);
  const [safetyNotice, setSafetyNotice] = useState('');
  const [image, setImage] = useState('');
  const [imageAlt, setImageAlt] = useState('');
  const [gallery, setGallery] = useState<string[]>([]);
  const [isFeaturedKit, setIsFeaturedKit] = useState(false);
  const [isTherapeutic, setIsTherapeutic] = useState(false);
  const [status, setStatus] = useState<CmsPublishStatus>('published');

  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingProduct) {
      setCode(editingProduct.code);
      setName(editingProduct.name);
      setCategory(editingProduct.category);
      setPrice(String(editingProduct.price));
      setRecommendedAge(editingProduct.recommendedAge ?? '');
      setPedagogicalIntent(editingProduct.pedagogicalIntent);
      setSkillsText(editingProduct.skills.join('\n'));
      setBenefitsText(editingProduct.benefits.join('\n'));
      setContentsText((editingProduct.contents ?? []).join('\n'));
      setVariantsLabel(editingProduct.variantsLabel ?? '');
      setVariantsText((editingProduct.variants ?? []).join('\n'));
      setPriceVariants(editingProduct.priceVariants ?? []);
      setSafetyNotice(editingProduct.safetyNotice ?? '');
      setImage(editingProduct.image);
      setImageAlt(editingProduct.imageAlt);
      setGallery(editingProduct.gallery ?? []);
      setIsFeaturedKit(Boolean(editingProduct.isFeaturedKit));
      setIsTherapeutic(Boolean(editingProduct.isTherapeutic));
      setStatus(editingProduct.status ?? 'published');
    } else {
      setCode('');
      setName('');
      setCategory('bebes-estimulacion-sensorial');
      setPrice('');
      setRecommendedAge('');
      setPedagogicalIntent('');
      setSkillsText('');
      setBenefitsText('');
      setContentsText('');
      setVariantsLabel('');
      setVariantsText('');
      setPriceVariants([]);
      setSafetyNotice('');
      setImage('');
      setImageAlt('');
      setGallery([]);
      setIsFeaturedKit(false);
      setIsTherapeutic(false);
      setStatus('published');
    }
    setErrorMessage(null);
  }, [isOpen, editingProduct]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleMainImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMessage('Selecciona una imagen JPG, PNG o WebP.');
      return;
    }

    setErrorMessage(null);
    setIsUploadingImage(true);
    try {
      const uploadedUrl = await uploadCmsMedia(
        authToken,
        file,
        'image',
        file.name
      );
      setImage(uploadedUrl);
      if (!imageAlt.trim() && name.trim()) {
        setImageAlt(`Material didáctico ${name.trim()} de LudoKits`);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'No pudimos subir la fotografía.'
      );
    } finally {
      setIsUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleGalleryUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMessage('Las fotos de galería deben ser JPG, PNG o WebP.');
      return;
    }

    setErrorMessage(null);
    setIsUploadingImage(true);
    try {
      const uploadedUrl = await uploadCmsMedia(
        authToken,
        file,
        'image',
        file.name
      );
      setGallery((prev) => [...prev, uploadedUrl]);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'No pudimos subir la foto adicional.'
      );
    } finally {
      setIsUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanCode = code.trim();
    const cleanName = name.trim();
    const numericPrice = Number(price);

    if (!cleanCode) {
      setErrorMessage('Escribe el código del producto (ej: LK46).');
      return;
    }
    if (!cleanName) {
      setErrorMessage('Escribe el nombre del producto.');
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      setErrorMessage('Ingresa un precio válido en pesos colombianos.');
      return;
    }
    if (!image.trim() || !isValidSafeMediaUrl(image)) {
      setErrorMessage(
        'Sube una fotografía principal o ingresa una ruta válida (/assets/... o https://...).'
      );
      return;
    }

    const cleanPriceVariants = priceVariants
      .map((pv) => ({
        label: pv.label.trim(),
        price: Math.max(0, Math.round(Number(pv.price) || 0)),
      }))
      .filter((pv) => pv.label.length > 0);

    const payload: Omit<Product, 'id'> = {
      code: cleanCode,
      name: cleanName,
      category,
      price: Math.round(numericPrice),
      priceVariants: cleanPriceVariants.length > 0 ? cleanPriceVariants : undefined,
      recommendedAge: recommendedAge.trim() || undefined,
      pedagogicalIntent:
        pedagogicalIntent.trim() ||
        'Material didáctico seleccionado con intención pedagógica para acompañar el juego y desarrollo infantil.',
      skills: linesToArray(skillsText),
      benefits: linesToArray(benefitsText),
      contents: linesToArray(contentsText),
      variantsLabel: variantsLabel.trim() || undefined,
      variants: linesToArray(variantsText),
      safetyNotice: safetyNotice.trim() || undefined,
      isTherapeutic,
      isFeaturedKit,
      image: image.trim(),
      gallery: gallery.filter((u) => isValidSafeMediaUrl(u)),
      imageAlt: imageAlt.trim() || `${cleanName} · LudoKits`,
      status,
    };

    setIsSaving(true);
    try {
      await onSaveProduct(payload, editingProduct?.id);
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'No pudimos guardar el producto.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#33352F]/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-cms-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#FDFBF6] border border-[#D9C7B4] rounded-2xl w-full max-w-4xl max-h-[92vh] overflow-y-auto shadow-xl">
        <div className="sticky top-0 z-10 bg-[#FDFBF6]/95 backdrop-blur-xs px-5 sm:px-6 py-4 border-b border-[#D9C7B4]/75 flex items-center justify-between gap-4">
          <div>
            <h2
              id="product-cms-modal-title"
              className="font-editorial text-xl sm:text-2xl font-semibold text-[#2D312C]"
            >
              {isEditing
                ? `Editar producto · ${editingProduct?.code}`
                : 'Agregar nuevo producto al catálogo'}
            </h2>
            <p className="text-xs sm:text-sm text-[#33352F]/75 mt-0.5">
              Los cambios publicados se reflejan de inmediato en la tienda LudoKits.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar editor de producto"
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-[#D9C7B4] text-[#33352F] hover:bg-[#F4F0E8] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            {/* Left column: Photo + Gallery + Visibility */}
            <div className="md:col-span-5 space-y-4">
              <div className="p-4 rounded-2xl bg-[#FAF7EE] border border-[#D9C7B4]/80 space-y-3">
                <span className="block text-xs font-semibold text-[#2D312C]">
                  Fotografía principal *
                </span>
                <div className="aspect-[4/3] rounded-xl bg-[#F4F0E8] border border-[#D9C7B4]/70 overflow-hidden p-2 flex items-center justify-center">
                  {image ? (
                    <ProductImage
                      src={image}
                      alt={imageAlt || name || 'Vista previa del producto'}
                      title={name || 'Producto LudoKits'}
                      fit="contain"
                      className="w-full h-full rounded-lg"
                    />
                  ) : (
                    <div className="text-center text-[#33352F]/60 space-y-1.5 p-4">
                      <ImageIcon className="w-7 h-7 mx-auto text-[#3B5241]/70" />
                      <p className="text-xs">Sube una imagen o pega la ruta</p>
                    </div>
                  )}
                </div>

                <label className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold text-[#FDFBF6] bg-[#3B5241] hover:bg-[#2D312C] rounded-lg transition-colors cursor-pointer min-h-[42px]">
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {isUploadingImage
                      ? 'Subiendo imagen...'
                      : image
                        ? 'Cambiar fotografía'
                        : 'Subir fotografía'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleMainImageUpload}
                    disabled={isUploadingImage}
                    className="sr-only"
                  />
                </label>

                <div>
                  <label
                    htmlFor="cms-prod-image-url"
                    className="block text-[11px] font-medium text-[#33352F]/75 mb-1"
                  >
                    O ruta / URL directa de la imagen
                  </label>
                  <input
                    id="cms-prod-image-url"
                    type="text"
                    value={image}
                    onChange={(e) => setImage(e.target.value)}
                    placeholder="/assets/products/mi_producto.jpg"
                    className="w-full px-3 py-2 text-xs bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241]"
                  />
                </div>
              </div>

              {/* Additional Gallery Photos */}
              <div className="p-4 rounded-2xl bg-[#FAF7EE] border border-[#D9C7B4]/80 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#2D312C]">
                    Galería adicional ({gallery.length})
                  </span>
                  <label className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-[#2D312C] bg-[#FDFBF6] hover:bg-[#F4F0E8] border border-[#D9C7B4] rounded-lg cursor-pointer">
                    <Plus className="w-3 h-3" aria-hidden="true" />
                    <span>Agregar foto</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleGalleryUpload}
                      disabled={isUploadingImage}
                      className="sr-only"
                    />
                  </label>
                </div>

                {gallery.length > 0 && (
                  <div className="grid grid-cols-3 gap-2">
                    {gallery.map((gUrl, idx) => (
                      <div
                        key={`${gUrl}-${idx}`}
                        className="relative aspect-square rounded-lg bg-[#F4F0E8] border border-[#D9C7B4]/70 overflow-hidden p-1"
                      >
                        <ProductImage
                          src={gUrl}
                          alt={`Foto adicional ${idx + 1}`}
                          fit="cover"
                          className="w-full h-full rounded"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setGallery((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          aria-label={`Quitar foto ${idx + 1}`}
                          className="absolute top-1 right-1 w-6 h-6 rounded-full bg-[#2D312C]/80 text-[#FDFBF6] flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Publication & Featured Flags */}
              <div className="p-4 rounded-2xl bg-[#FAF7EE] border border-[#D9C7B4]/80 space-y-3">
                <div>
                  <label
                    htmlFor="cms-prod-status"
                    className="block text-xs font-semibold text-[#2D312C] mb-1.5"
                  >
                    Estado en tienda
                  </label>
                  <select
                    id="cms-prod-status"
                    value={status}
                    onChange={(e) =>
                      setStatus(e.target.value as CmsPublishStatus)
                    }
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241]"
                  >
                    <option value="published">Publicado (visible al público)</option>
                    <option value="draft">Borrador (solo visible para ti)</option>
                  </select>
                </div>

                <label className="flex items-center gap-2.5 text-xs sm:text-sm text-[#2D312C] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFeaturedKit}
                    onChange={(e) => setIsFeaturedKit(e.target.checked)}
                    className="w-4 h-4 accent-[#3B5241]"
                  />
                  <span>Mostrar también en Kits educativos destacados</span>
                </label>

                <label className="flex items-center gap-2.5 text-xs sm:text-sm text-[#2D312C] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isTherapeutic}
                    onChange={(e) => setIsTherapeutic(e.target.checked)}
                    className="w-4 h-4 accent-[#3B5241]"
                  />
                  <span>Uso bajo orientación profesional / terapéutica</span>
                </label>
              </div>
            </div>

            {/* Right column: Core Product Details */}
            <div className="md:col-span-7 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label
                    htmlFor="cms-prod-code"
                    className="block text-xs font-semibold text-[#2D312C] mb-1.5"
                  >
                    Código *
                  </label>
                  <input
                    id="cms-prod-code"
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="LK46"
                    className="w-full px-3 py-2.5 text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="cms-prod-name"
                    className="block text-xs font-semibold text-[#2D312C] mb-1.5"
                  >
                    Nombre del producto *
                  </label>
                  <input
                    id="cms-prod-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej: Tablero de ensartado Montessori"
                    className="w-full px-3 py-2.5 text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="cms-prod-category"
                    className="block text-xs font-semibold text-[#2D312C] mb-1.5"
                  >
                    Categoría *
                  </label>
                  <select
                    id="cms-prod-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as CategoryId)}
                    className="w-full px-3 py-2.5 text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241]"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.keyword} · {cat.shortName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="cms-prod-price"
                    className="block text-xs font-semibold text-[#2D312C] mb-1.5"
                  >
                    Precio base (COP) *
                  </label>
                  <input
                    id="cms-prod-price"
                    type="number"
                    min={0}
                    step={500}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="45000"
                    className="w-full px-3 py-2.5 text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] tabular-nums focus:outline-none focus:border-[#3B5241]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="cms-prod-age"
                    className="block text-xs font-semibold text-[#2D312C] mb-1.5"
                  >
                    Edad sugerida en ficha (opcional)
                  </label>
                  <input
                    id="cms-prod-age"
                    type="text"
                    value={recommendedAge}
                    onChange={(e) => setRecommendedAge(e.target.value)}
                    placeholder="Ej: Desde los 2 años"
                    className="w-full px-3 py-2.5 text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cms-prod-variants-label"
                    className="block text-xs font-semibold text-[#2D312C] mb-1.5"
                  >
                    Título de opciones (opcional)
                  </label>
                  <input
                    id="cms-prod-variants-label"
                    type="text"
                    value={variantsLabel}
                    onChange={(e) => setVariantsLabel(e.target.value)}
                    placeholder="Ej: Motivos disponibles"
                    className="w-full px-3 py-2.5 text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="cms-prod-intent"
                  className="block text-xs font-semibold text-[#2D312C] mb-1.5"
                >
                  Intención educativa / descripción corta
                </label>
                <textarea
                  id="cms-prod-intent"
                  rows={2}
                  value={pedagogicalIntent}
                  onChange={(e) => setPedagogicalIntent(e.target.value)}
                  placeholder="¿Para qué sirve este material y qué acompaña?"
                  className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241] resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="cms-prod-skills"
                    className="block text-xs font-semibold text-[#2D312C] mb-1.5"
                  >
                    Habilidades clave (una por línea)
                  </label>
                  <textarea
                    id="cms-prod-skills"
                    rows={3}
                    value={skillsText}
                    onChange={(e) => setSkillsText(e.target.value)}
                    placeholder={'Pinza fina\nCoordinación ojo-mano\nAtención'}
                    className="w-full px-3 py-2 text-xs bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cms-prod-benefits"
                    className="block text-xs font-semibold text-[#2D312C] mb-1.5"
                  >
                    ¿Qué puede favorecer? (una por línea)
                  </label>
                  <textarea
                    id="cms-prod-benefits"
                    rows={3}
                    value={benefitsText}
                    onChange={(e) => setBenefitsText(e.target.value)}
                    placeholder={'Fortalece la coordinación manual\nInvita al juego autónomo'}
                    className="w-full px-3 py-2 text-xs bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="cms-prod-contents"
                    className="block text-xs font-semibold text-[#2D312C] mb-1.5"
                  >
                    Contenido del producto (uno por línea)
                  </label>
                  <textarea
                    id="cms-prod-contents"
                    rows={3}
                    value={contentsText}
                    onChange={(e) => setContentsText(e.target.value)}
                    placeholder={'1 base en madera\n12 piezas geométricas'}
                    className="w-full px-3 py-2 text-xs bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cms-prod-variants"
                    className="block text-xs font-semibold text-[#2D312C] mb-1.5"
                  >
                    Opciones / motivos (uno por línea)
                  </label>
                  <textarea
                    id="cms-prod-variants"
                    rows={3}
                    value={variantsText}
                    onChange={(e) => setVariantsText(e.target.value)}
                    placeholder={'Animales de la granja\nMedios de transporte'}
                    className="w-full px-3 py-2 text-xs bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241]"
                  />
                </div>
              </div>

              {/* Price Variants */}
              <div className="p-3.5 rounded-xl bg-[#FAF7EE] border border-[#D9C7B4]/75 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#2D312C]">
                    Presentaciones con distinto precio (opcional)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPriceVariants((prev) => [
                        ...prev,
                        { label: '', price: Number(price) || 0 },
                      ])
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#2D312C] bg-[#FDFBF6] hover:bg-[#F4F0E8] border border-[#D9C7B4] rounded-lg cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Añadir presentación</span>
                  </button>
                </div>

                {priceVariants.map((pv, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={pv.label}
                      onChange={(e) =>
                        setPriceVariants((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, label: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Ej: Set x 3 unidades"
                      className="flex-1 px-2.5 py-1.5 text-xs bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg"
                    />
                    <input
                      type="number"
                      min={0}
                      step={500}
                      value={pv.price}
                      onChange={(e) =>
                        setPriceVariants((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? { ...item, price: Number(e.target.value) || 0 }
                              : item
                          )
                        )
                      }
                      className="w-28 px-2.5 py-1.5 text-xs bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPriceVariants((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                      aria-label="Quitar presentación"
                      className="p-1.5 text-[#9E4758] hover:bg-[#FFF3F5] rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div>
                <label
                  htmlFor="cms-prod-safety"
                  className="block text-xs font-semibold text-[#2D312C] mb-1.5"
                >
                  Nota de seguridad o acompañamiento (opcional)
                </label>
                <input
                  id="cms-prod-safety"
                  type="text"
                  value={safetyNotice}
                  onChange={(e) => setSafetyNotice(e.target.value)}
                  placeholder="Ej: Usar siempre bajo supervisión de un adulto."
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-[#FAF9F6] border border-[#D9C7B4] rounded-lg text-[#2D312C] focus:outline-none focus:border-[#3B5241]"
                />
              </div>
            </div>
          </div>

          {errorMessage && (
            <p className="text-xs sm:text-sm font-medium text-[#9E4758]" role="alert">
              {errorMessage}
            </p>
          )}

          <div className="pt-4 border-t border-[#D9C7B4]/75 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs sm:text-sm font-medium text-[#2D312C] bg-[#F4F0E8] hover:bg-[#E6DDCE] border border-[#D9C7B4] rounded-lg transition-colors min-h-[44px] cursor-pointer"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={isUploadingImage || isSaving}
              className="px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#FDFBF6] bg-[#3B5241] hover:bg-[#2D312C] disabled:opacity-50 rounded-lg transition-colors min-h-[44px] cursor-pointer"
            >
              {isSaving
                ? 'Guardando producto...'
                : isEditing
                  ? 'Guardar cambios del producto'
                  : 'Guardar en catálogo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
