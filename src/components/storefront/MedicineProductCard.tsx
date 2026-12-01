import { Link } from 'react-router-dom';
import { Building2, Heart, Pill, ShoppingCart } from 'lucide-react';
import { Badge, Button } from '@/components/ui';
import { resolveMediaUrl } from '@/config/env';
import type { PublicMedicine } from '@/types/catalog';

interface MedicineProductCardProps {
  medicine: PublicMedicine;
  onQuickAdd?: (medicine: PublicMedicine) => void;
  onToggleWishlist?: (medicine: PublicMedicine) => void;
  wishlisted?: boolean;
  busy?: boolean;
}

export function MedicineProductCard({
  medicine,
  onQuickAdd,
  onToggleWishlist,
  wishlisted = false,
  busy = false,
}: MedicineProductCardProps) {
  const imgUrl = resolveMediaUrl(medicine.primaryImageUrl);
  const detailPath = `/medicines/${medicine.slug}`;
  const hasDiscount = medicine.mrpPrice > medicine.sellingPrice;
  const discountPct = hasDiscount
    ? Math.round(((medicine.mrpPrice - medicine.sellingPrice) / medicine.mrpPrice) * 100)
    : 0;

  return (
    <article className="medexa-card group relative flex h-full flex-col justify-between rounded-[var(--medexa-radius-lg)] border border-border-subtle bg-surface-canvas p-4 shadow-[var(--medexa-shadow-xs)] transition-all hover:border-brand-600 hover:shadow-[var(--medexa-shadow-md)]">
      {/* Product Image + Floating Wishlist & Rx Badge */}
      <div>
        <div className="relative overflow-hidden rounded-[var(--medexa-radius-md)] border border-border-subtle bg-surface-soft">
          <Link to={detailPath} className="block">
            {imgUrl ? (
              <img
                src={imgUrl}
                alt={medicine.name}
                loading="lazy"
                className="aspect-[4/3] w-full object-contain p-3 transition-transform duration-200 group-hover:scale-[1.03]"
              />
            ) : (
              <div className="flex aspect-[4/3] w-full items-center justify-center bg-gradient-to-br from-brand-50/70 to-surface-soft">
                <Pill className="h-10 w-10 text-brand-700/40" aria-hidden="true" />
              </div>
            )}
          </Link>

          <div className="pointer-events-none absolute top-2 left-2 flex items-center gap-1.5">
            <Badge variant={medicine.prescriptionRequired ? 'warning' : 'success'}>
              {medicine.prescriptionRequired ? 'Rx' : 'OTC'}
            </Badge>
            {discountPct > 0 && (
              <span className="rounded-full bg-[#e8f6f3] px-2 py-0.5 text-[11px] font-bold text-[#0f766e]">
                {discountPct}% OFF
              </span>
            )}
          </div>

          {onToggleWishlist && (
            <button
              type="button"
              onClick={() => onToggleWishlist(medicine)}
              disabled={busy}
              aria-label={wishlisted ? `Remove ${medicine.name} from wishlist` : `Save ${medicine.name} to wishlist`}
              className="absolute top-2 right-2 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full border border-border-subtle bg-surface-canvas/95 text-ink-secondary shadow-xs transition-colors hover:border-brand-700 hover:text-brand-700 cursor-pointer"
            >
              <Heart
                className={`h-4 w-4 ${wishlisted ? 'fill-[#b42318] text-[#b42318]' : ''}`}
                aria-hidden="true"
              />
            </button>
          )}
        </div>

        {/* Category & Title */}
        <div className="mt-3 space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-700 truncate">
            {medicine.categoryName}
          </p>
          <h3 className="text-sm font-bold text-ink-primary leading-snug line-clamp-2 min-h-[2.5rem]">
            <Link to={detailPath} className="hover:text-brand-800">
              {medicine.name}
            </Link>
          </h3>
          <p className="text-xs font-medium text-ink-secondary truncate">
            {medicine.brand} • {medicine.packSize}
          </p>
          <p className="text-xs text-ink-muted line-clamp-1">
            {medicine.genericName ? `${medicine.genericName}${medicine.strength ? ` (${medicine.strength})` : ''}` : medicine.composition}
          </p>
        </div>
      </div>

      {/* Price, Stock & Full-Width Action Button */}
      <footer className="mt-3 space-y-2.5 border-t border-border-subtle pt-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-1.5 tabular-nums">
            <span className="text-base font-bold text-ink-primary">
              ₹{medicine.sellingPrice.toFixed(2)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-ink-muted line-through">
                ₹{medicine.mrpPrice.toFixed(2)}
              </span>
            )}
          </div>
          <span className="text-[11px] font-semibold">
            {medicine.inStock ? (
              <span className="text-brand-800">{medicine.availableQuantity} in stock</span>
            ) : (
              <span className="text-[#b42318]">Out of stock</span>
            )}
          </span>
        </div>

        <p className="flex items-center gap-1 text-[11px] text-ink-muted">
          <Building2 className="h-3.5 w-3.5 text-brand-700 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {medicine.pharmacyName}
            {medicine.pharmacyCity ? ` • ${medicine.pharmacyCity}` : ''}
          </span>
        </p>

        {onQuickAdd ? (
          <Button
            type="button"
            size="sm"
            fullWidth
            disabled={!medicine.inStock || busy}
            onClick={() => onQuickAdd(medicine)}
            leftIcon={<ShoppingCart className="h-3.5 w-3.5 shrink-0" />}
          >
            {medicine.inStock ? 'Add to Cart' : 'Out of Stock'}
          </Button>
        ) : (
          <Link to={detailPath} className="block">
            <Button type="button" size="sm" variant="outline" fullWidth>
              View Details
            </Button>
          </Link>
        )}
      </footer>
    </article>
  );
}
