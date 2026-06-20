import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router";
import {
  ChevronLeft, ChevronRight, ShoppingBag, Check,
  Share2, MessageCircle, Truck, ShieldCheck, RotateCcw, X, Play,
  Package, Star
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useSeo } from "@/hooks/useSeo";
import { useSettings } from "@/context/SettingsContext";
import ProductCard from "@/components/ProductCard";

interface ProductVariant {
  id?: number;
  productId?: number;
  color: string;
  colorHex: string | null;
  size: string;
  stock: number | null;
}

interface Product {
  id: number;
  name: string;
  description: string | null;
  price: string;
  salePrice: string | null;
  images: string[] | null;
  imageUrl?: string | null;
  videoUrl?: string | null;
  category: string;
  sizes: string[] | null;
  colors: string[] | null;
  isFeatured: boolean | null;
  isNew: boolean | null;
  isBestseller: boolean | null;
  stock: number | null;
  variants?: ProductVariant[];
  createdAt?: string;
}

const categoryLabel: Record<string, string> = {
  bodies: "Bodies",
  conjuntos: "Conjuntos",
  accesorios: "Accesorios",
  regalo: "Sets de regalo",
};

const TRUST_BADGES = [
  { icon: Truck, text: "Envío a todo el país" },
  { icon: ShieldCheck, text: "Compra protegida" },
  { icon: RotateCcw, text: "Cambios y devoluciones" },
  { icon: Package, text: "Embalaje seguro" },
];

export default function Producto() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { get } = useSettings();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [activeImg, setActiveImg] = useState(0);
  const [showGallery, setShowGallery] = useState(false);
  const [galleryIdx, setGalleryIdx] = useState(0);

  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const [addError, setAddError] = useState(false);
  const [copied, setCopied] = useState(false);

  const thumbsRef = useRef<HTMLDivElement>(null);

  // ── Fetch product ──────────────────────────────────────────────────
  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setProduct(null);
    setActiveImg(0);
    setSelectedColor(null);
    setSelectedSize(null);

    fetch(`/api/products/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) { setNotFound(true); return; }
        setProduct(data);
        // Fetch related
        return fetch(`/api/products?category=${data.category}&limit=4`)
          .then((r) => r.json())
          .then((res) => {
            const others = (res.items ?? []).filter((p: Product) => p.id !== data.id);
            setRelated(others.slice(0, 3));
          });
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [id]);

  // ── SEO ────────────────────────────────────────────────────────────
  useSeo({
    title: product
      ? `${product.name} | Melli Melos`
      : "Producto | Melli Melos",
    description: product?.description
      ? `${product.description.slice(0, 155)}`
      : "Ropa de bebé premium de 0 a 24 meses. Envíos a toda Argentina.",
    path: `/producto/${id}`,
  });

  // JSON-LD Product structured data
  useEffect(() => {
    if (!product) return;
    const existing = document.getElementById("ld-product");
    if (existing) existing.remove();
    const script = document.createElement("script");
    script.id = "ld-product";
    script.type = "application/ld+json";
    const price = parseFloat(product.price);
    const salePrice = product.salePrice ? parseFloat(product.salePrice) : null;
    const images = product.images?.length ? product.images : product.imageUrl ? [product.imageUrl] : [];
    script.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      description: product.description ?? undefined,
      image: images.map((img) =>
        img.startsWith("http") ? img : `https://www.mellimelos.site${img}`
      ),
      brand: { "@type": "Brand", name: "Melli Melos" },
      category: categoryLabel[product.category] ?? product.category,
      offers: {
        "@type": "Offer",
        priceCurrency: "ARS",
        price: salePrice ?? price,
        availability: "https://schema.org/InStock",
        seller: { "@type": "Organization", name: "Melli Melos" },
        url: `https://www.mellimelos.site/producto/${product.id}`,
      },
    });
    document.head.appendChild(script);
    return () => { document.getElementById("ld-product")?.remove(); };
  }, [product]);

  // ── Derived data ───────────────────────────────────────────────────
  const allImages: string[] = product?.images?.length
    ? product.images
    : product?.imageUrl
      ? [product.imageUrl]
      : ["/images/products/product-1.jpg"];

  const colorMap = new Map<string, string>();
  (product?.variants ?? []).forEach((v) => {
    if (!colorMap.has(v.color)) colorMap.set(v.color, v.colorHex ?? "#E8E8E8");
  });
  const availableColors = Array.from(colorMap.entries());

  const sizeSet = new Set<string>();
  (product?.variants ?? []).forEach((v) => {
    if (!selectedColor || v.color === selectedColor) sizeSet.add(v.size);
  });
  const availableSizes = Array.from(sizeSet);

  const price = product ? parseFloat(product.price) : 0;
  const salePrice = product?.salePrice ? parseFloat(product.salePrice) : null;
  const discount = salePrice ? Math.round((1 - salePrice / price) * 100) : 0;
  const hasVideo = !!product?.videoUrl;
  const galleryMedia = [...allImages, ...(hasVideo && product?.videoUrl ? [product.videoUrl] : [])];

  // ── Handlers ───────────────────────────────────────────────────────
  const handleAddToCart = () => {
    if (!product) return;
    if (availableColors.length > 0 && !selectedColor) { setAddError(true); setTimeout(() => setAddError(false), 2000); return; }
    if (availableSizes.length > 0 && !selectedSize) { setAddError(true); setTimeout(() => setAddError(false), 2000); return; }
    addItem({
      productId: product.id,
      name: product.name,
      price: salePrice ?? price,
      imageUrl: allImages[0],
      color: selectedColor ?? "Único",
      size: selectedSize ?? "Único",
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const handleWhatsApp = () => {
    if (!product) return;
    const msg = encodeURIComponent(
      `¡Hola Melli Melos! Me interesa el producto "${product.name}" (${window.location.href}). ¿Pueden darme más información?`
    );
    window.open(`https://wa.me/${get("whatsapp")}?text=${msg}`, "_blank");
  };

  const handleShare = async () => {
    if (!product) return;
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title: product.name, url }).catch(() => {});
    } else {
      await navigator.clipboard.writeText(url).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // ── Loading ────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen pt-[88px] bg-[#FFF8F0]">
        <div className="mx-auto px-6 py-16" style={{ maxWidth: 1280 }}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <div className="space-y-4">
              <div className="aspect-square rounded-2xl bg-[#F0EDE8] animate-pulse" />
              <div className="flex gap-3">
                {[0,1,2].map((i) => <div key={i} className="w-20 h-20 rounded-xl bg-[#F0EDE8] animate-pulse" />)}
              </div>
            </div>
            <div className="space-y-4 pt-4">
              {[80, 60, 40, 100, 40].map((w, i) => (
                <div key={i} className="h-6 rounded-lg bg-[#F0EDE8] animate-pulse" style={{ width: `${w}%` }} />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="min-h-screen pt-[88px] bg-[#FFF8F0] flex items-center justify-center">
        <div className="text-center px-6">
          <p className="font-body text-6xl mb-4">👶</p>
          <h1 className="font-display text-3xl font-bold text-[#2D2D2D] mb-3">Producto no encontrado</h1>
          <p className="font-body text-[#6B6B6B] mb-8">El producto que buscás no existe o fue eliminado.</p>
          <Link to="/catalogo" className="inline-flex items-center gap-2 bg-[#2D2D2D] text-white font-body font-medium px-8 py-3.5 rounded-full hover:bg-[#F8E1E4] hover:text-[#2D2D2D] transition-all">
            <ChevronLeft size={16} /> Ver catálogo completo
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-[88px] bg-[#FFF8F0]">
      {/* Breadcrumb */}
      <div className="border-b border-[#E8DDD8] bg-white/60">
        <div className="mx-auto px-6 py-3" style={{ maxWidth: 1280 }}>
          <nav className="flex items-center gap-2 font-body text-xs text-[#6B6B6B]">
            <Link to="/" className="hover:text-[#D4A5A5] transition-colors">Inicio</Link>
            <ChevronRight size={12} />
            <Link to="/catalogo" className="hover:text-[#D4A5A5] transition-colors">Catálogo</Link>
            <ChevronRight size={12} />
            <Link to={`/catalogo?categoria=${product.category}`} className="hover:text-[#D4A5A5] transition-colors capitalize">
              {categoryLabel[product.category] ?? product.category}
            </Link>
            <ChevronRight size={12} />
            <span className="text-[#2D2D2D] font-medium truncate max-w-[200px]">{product.name}</span>
          </nav>
        </div>
      </div>

      {/* Main */}
      <div className="mx-auto px-6 py-10" style={{ maxWidth: 1280 }}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 xl:gap-20">

          {/* ── LEFT: Gallery ──────────────────────────────── */}
          <div className="space-y-4">
            {/* Main image */}
            <div
              className="relative aspect-square rounded-2xl overflow-hidden bg-[#F8F8F8] cursor-zoom-in group"
              onClick={() => { setGalleryIdx(activeImg); setShowGallery(true); }}
            >
              {activeImg < allImages.length ? (
                <img
                  src={allImages[activeImg]}
                  alt={product.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              ) : (
                <video src={product.videoUrl ?? ""} className="w-full h-full object-cover" controls />
              )}

              {/* Badges */}
              <div className="absolute top-4 left-4 flex flex-col gap-2">
                {product.isNew && <span className="bg-[#E8F5E9] text-[#4a7c59] text-xs font-body font-semibold px-3 py-1 rounded-full">Nuevo</span>}
                {product.isBestseller && <span className="bg-[#FAD4C0] text-[#8b6914] text-xs font-body font-semibold px-3 py-1 rounded-full">Más vendido</span>}
                {discount > 0 && <span className="bg-[#2D2D2D] text-white text-xs font-body font-bold px-3 py-1 rounded-full">-{discount}%</span>}
              </div>

              {/* Expand icon */}
              <div className="absolute bottom-4 right-4 bg-white/80 backdrop-blur-sm p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                <Share2 size={14} className="text-[#2D2D2D]" />
              </div>

              {/* Prev/next arrows */}
              {galleryMedia.length > 1 && (
                <>
                  <button
                    onClick={(e) => { e.stopPropagation(); setActiveImg((i) => Math.max(0, i - 1)); }}
                    className="absolute left-3 top-1/2 -translate-y-1/2 bg-white/80 backdrop-blur-sm p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); setActiveImg((i) => Math.min(galleryMedia.length - 1, i + 1)); }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 bg-white/80 backdrop-blur-sm p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white"
                  >
                    <ChevronRight size={16} />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnails */}
            <div ref={thumbsRef} className="flex gap-3 overflow-x-auto pb-1 scrollbar-none">
              {allImages.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setActiveImg(i)}
                  className={`flex-shrink-0 w-20 h-20 rounded-xl overflow-hidden border-2 transition-all ${
                    activeImg === i ? "border-[#2D2D2D]" : "border-transparent hover:border-[#D4A5A5]"
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
              {hasVideo && product.videoUrl && (
                <button
                  onClick={() => setActiveImg(allImages.length)}
                  className={`flex-shrink-0 w-20 h-20 rounded-xl overflow-hidden border-2 relative transition-all ${
                    activeImg === allImages.length ? "border-[#2D2D2D]" : "border-transparent hover:border-[#D4A5A5]"
                  }`}
                >
                  <div className="w-full h-full bg-[#2D2D2D]/80 flex items-center justify-center">
                    <Play size={20} className="text-white fill-white" />
                  </div>
                </button>
              )}
            </div>
          </div>

          {/* ── RIGHT: Info ────────────────────────────────── */}
          <div className="lg:sticky lg:top-[100px] self-start space-y-6">
            {/* Category + badges */}
            <div className="flex items-center gap-3">
              <Link
                to={`/catalogo?categoria=${product.category}`}
                className="font-body text-xs text-[#D4A5A5] uppercase tracking-[2px] font-medium hover:text-[#c98e8e] transition-colors"
              >
                {categoryLabel[product.category] ?? product.category}
              </Link>
              {product.isBestseller && (
                <span className="flex items-center gap-1 font-body text-xs text-[#D4A5A5]">
                  <Star size={11} fill="#D4A5A5" /> Más vendido
                </span>
              )}
            </div>

            {/* Name */}
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#2D2D2D] leading-tight text-balance">
              {product.name}
            </h1>

            {/* Rating stars (decorative) */}
            <div className="flex items-center gap-2">
              <div className="flex gap-0.5">
                {[1,2,3,4,5].map((s) => (
                  <Star key={s} size={14} className="text-[#D4A5A5]" fill={s <= 5 ? "#D4A5A5" : "transparent"} />
                ))}
              </div>
              <span className="font-body text-sm text-[#6B6B6B]">+200 ventas</span>
            </div>

            {/* Price */}
            <div className="flex items-end gap-3">
              <span className="font-display text-4xl font-bold text-[#2D2D2D]">
                ${(salePrice ?? price).toLocaleString("es-AR")}
              </span>
              {salePrice && (
                <div className="flex flex-col mb-1">
                  <span className="font-body text-base text-[#B0A8A0] line-through">${price.toLocaleString("es-AR")}</span>
                  <span className="font-body text-xs text-[#4a7c59] font-semibold">Ahorrás ${(price - salePrice).toLocaleString("es-AR")}</span>
                </div>
              )}
            </div>

            {/* Description */}
            {product.description && (
              <p className="font-body text-[15px] text-[#4A4A4A] leading-relaxed border-t border-[#E8DDD8] pt-5">
                {product.description}
              </p>
            )}

            {/* Color selector */}
            {availableColors.length > 0 && (
              <div>
                <p className="font-body text-sm font-medium text-[#2D2D2D] mb-3">
                  Color{selectedColor ? <span className="font-normal text-[#6B6B6B] ml-1">— {selectedColor}</span> : ""}
                </p>
                <div className="flex flex-wrap gap-3">
                  {availableColors.map(([color, hex]) => (
                    <button
                      key={color}
                      onClick={() => { setSelectedColor(color); setSelectedSize(null); setAddError(false); }}
                      title={color}
                      className={`w-9 h-9 rounded-full border-4 transition-all duration-200 hover:scale-110 ${
                        selectedColor === color
                          ? "border-[#2D2D2D] scale-110"
                          : "border-white shadow-[0_0_0_2px_#E8DDD8]"
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Size selector */}
            {availableSizes.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <p className="font-body text-sm font-medium text-[#2D2D2D]">Talle</p>
                  <Link to="/terminos" className="font-body text-xs text-[#D4A5A5] hover:underline">Guía de talles</Link>
                </div>
                <div className="flex flex-wrap gap-2">
                  {availableSizes.map((size) => (
                    <button
                      key={size}
                      onClick={() => { setSelectedSize(size); setAddError(false); }}
                      className={`min-w-[60px] px-4 py-2.5 text-sm font-body font-medium rounded-xl border-2 transition-all duration-200 ${
                        selectedSize === size
                          ? "bg-[#2D2D2D] border-[#2D2D2D] text-white"
                          : "bg-white border-[#E8DDD8] text-[#2D2D2D] hover:border-[#2D2D2D]"
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Error message */}
            {addError && (
              <p className="font-body text-sm text-red-500 animate-in fade-in slide-in-from-top-1 duration-200">
                {!selectedColor && availableColors.length > 0
                  ? "Por favor elegí un color"
                  : "Por favor elegí un talle"}
              </p>
            )}

            {/* CTA buttons */}
            <div className="flex flex-col gap-3 pt-1">
              <button
                onClick={handleAddToCart}
                className={`flex items-center justify-center gap-2.5 w-full py-4 rounded-2xl font-body font-semibold text-base transition-all duration-300 ${
                  added
                    ? "bg-[#E8F5E9] text-[#4a7c59]"
                    : "bg-[#2D2D2D] text-white hover:bg-[#F8E1E4] hover:text-[#2D2D2D] active:scale-[0.98]"
                }`}
              >
                {added ? <><Check size={18} /> ¡Agregado al carrito!</> : <><ShoppingBag size={18} /> Agregar al carrito</>}
              </button>

              <button
                onClick={handleWhatsApp}
                className="flex items-center justify-center gap-2.5 w-full py-4 rounded-2xl font-body font-semibold text-base bg-[#F8E1E4] text-[#2D2D2D] hover:bg-[#25D366] hover:text-white transition-all duration-300 active:scale-[0.98]"
              >
                <MessageCircle size={18} /> Consultar por WhatsApp
              </button>
            </div>

            {/* Share */}
            <button
              onClick={handleShare}
              className="flex items-center gap-2 font-body text-sm text-[#6B6B6B] hover:text-[#2D2D2D] transition-colors"
            >
              <Share2 size={15} />
              {copied ? "¡Link copiado!" : "Compartir este producto"}
            </button>

            {/* Trust badges */}
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#E8DDD8]">
              {TRUST_BADGES.map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-center gap-2.5 font-body text-xs text-[#6B6B6B]">
                  <Icon size={14} className="text-[#D4A5A5] flex-shrink-0" />
                  {text}
                </div>
              ))}
            </div>

            {/* Back to catalog */}
            <button
              onClick={() => navigate(`/catalogo?categoria=${product.category}`)}
              className="flex items-center gap-1.5 font-body text-sm text-[#6B6B6B] hover:text-[#D4A5A5] transition-colors"
            >
              <ChevronLeft size={15} /> Ver más {categoryLabel[product.category] ?? product.category}
            </button>
          </div>
        </div>

        {/* ── Related products ───────────────────────────────── */}
        {related.length > 0 && (
          <section className="mt-20 pt-10 border-t border-[#E8DDD8]">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#2D2D2D] mb-8">
              También te puede interesar
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {related.map((p) => (
                <div key={p.id} onClick={() => navigate(`/producto/${p.id}`)} className="cursor-pointer">
                  <ProductCard product={p} />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* ── Fullscreen gallery modal ───────────────────────── */}
      {showGallery && (
        <div
          className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center"
          onClick={() => setShowGallery(false)}
        >
          <button
            className="absolute top-4 right-4 text-white/70 hover:text-white p-2 hover:bg-white/10 rounded-full z-10 transition-colors"
            onClick={() => setShowGallery(false)}
          >
            <X size={26} />
          </button>

          {galleryIdx < allImages.length ? (
            <img
              src={galleryMedia[galleryIdx] as string}
              alt=""
              className="max-w-[92vw] max-h-[88vh] object-contain rounded-xl select-none"
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <video
              src={product.videoUrl ?? ""}
              className="max-w-[92vw] max-h-[88vh] rounded-xl"
              controls
              autoPlay
              onClick={(e) => e.stopPropagation()}
            />
          )}

          {galleryMedia.length > 1 && (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); setGalleryIdx((i) => Math.max(0, i - 1)); }}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-white p-3 hover:bg-white/10 rounded-full transition-colors"
              >
                <ChevronLeft size={26} />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); setGalleryIdx((i) => Math.min(galleryMedia.length - 1, i + 1)); }}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-white p-3 hover:bg-white/10 rounded-full transition-colors"
              >
                <ChevronRight size={26} />
              </button>
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2.5">
                {galleryMedia.map((_, i) => (
                  <button
                    key={i}
                    onClick={(e) => { e.stopPropagation(); setGalleryIdx(i); }}
                    className={`rounded-full transition-all ${i === galleryIdx ? "bg-white w-6 h-2" : "bg-white/40 w-2 h-2"}`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
