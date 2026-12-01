import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  FolderTree,
  Headset,
  MapPin,
  Pill,
  Search,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { MedicineProductCard } from '@/components/storefront/MedicineProductCard';
import { AlertBanner, Badge, Button, Card, Modal } from '@/components/ui';
import { useNotifications } from '@/components/ui/NotificationContext';
import { resolveMediaUrl } from '@/config/env';
import { ROUTES } from '@/config/routes';
import { useAuth } from '@/features/auth/AuthContext';
import { storefrontApi } from '@/features/storefront/storefrontApi';
import { normalizeApiError } from '@/lib/errorHandler';
import type { PublicMedicine } from '@/types/catalog';
import type { DeliveryZoneCheck } from '@/types/storefront';

export function HomePage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [postalInput, setPostalInput] = useState('');
  const [zoneResult, setZoneResult] = useState<DeliveryZoneCheck | null>(null);
  const [rxGuideOpen, setRxGuideOpen] = useState(false);

  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { notify } = useNotifications();
  const { isAuthenticated, user } = useAuth();
  const isCustomer = isAuthenticated && user?.role === 'CUSTOMER';

  const homeQuery = useQuery({
    queryKey: ['public', 'storefront', 'home'],
    queryFn: storefrontApi.getHomeData,
  });

  const recentlyViewedQuery = useQuery({
    queryKey: ['customer', 'recently-viewed'],
    queryFn: storefrontApi.listRecentlyViewed,
    enabled: isCustomer,
  });

  const wishlistQuery = useQuery({
    queryKey: ['customer', 'wishlist'],
    queryFn: storefrontApi.listWishlist,
    enabled: isCustomer,
  });

  const zoneCheckMutation = useMutation({
    mutationFn: (postalCode: string) => storefrontApi.checkPostalDelivery(postalCode),
    onSuccess: (data) => setZoneResult(data),
    onError: (error) => {
      notify({
        variant: 'error',
        title: 'Postal Code Check Failed',
        message: normalizeApiError(error).message,
      });
    },
  });

  const addToCartMutation = useMutation({
    mutationFn: (medicine: PublicMedicine) =>
      storefrontApi.addToCart({ medicineId: medicine.id, quantity: 1 }),
    onSuccess: (_cart, medicine) => {
      void queryClient.invalidateQueries({ queryKey: ['customer', 'cart'] });
      notify({
        variant: 'success',
        title: 'Added to Cart',
        message: `${medicine.name} was added to your pharmacy cart.`,
      });
    },
    onError: (error) => {
      notify({
        variant: 'error',
        title: 'Unable to Add to Cart',
        message: normalizeApiError(error).message,
      });
    },
  });

  const toggleWishlistMutation = useMutation({
    mutationFn: async (medicine: PublicMedicine) => {
      const saved = wishlistIds.has(medicine.id);
      if (saved) {
        await storefrontApi.removeFromWishlist(medicine.id);
        return { saved: false, name: medicine.name };
      }
      await storefrontApi.addToWishlist(medicine.id);
      return { saved: true, name: medicine.name };
    },
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: ['customer', 'wishlist'] });
      notify({
        variant: 'success',
        title: result.saved ? 'Saved to Wishlist' : 'Removed from Wishlist',
        message: result.name,
      });
    },
    onError: (error) => {
      notify({
        variant: 'error',
        title: 'Wishlist Update Failed',
        message: normalizeApiError(error).message,
      });
    },
  });

  const wishlistIds = new Set((wishlistQuery.data ?? []).map((entry) => entry.medicine.id));

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = searchTerm.trim();
    navigate(query ? `${ROUTES.MEDICINES}?q=${encodeURIComponent(query)}` : ROUTES.MEDICINES);
  };

  const handlePostalCheck = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!postalInput.trim()) return;
    zoneCheckMutation.mutate(postalInput.trim());
  };

  const handleQuickAdd = (medicine: PublicMedicine) => {
    if (!isCustomer) {
      notify({
        variant: 'info',
        title: 'Customer Sign-In Required',
        message: 'Sign in with a customer account to add medicines to your cart.',
      });
      navigate(ROUTES.LOGIN);
      return;
    }
    addToCartMutation.mutate(medicine);
  };

  const handleWishlist = (medicine: PublicMedicine) => {
    if (!isCustomer) {
      navigate(ROUTES.LOGIN);
      return;
    }
    toggleWishlistMutation.mutate(medicine);
  };

  const homeData = homeQuery.data;

  return (
    <div>
      {/* Full-Viewport Horizontal Hero Banner */}
      <section className="relative flex min-h-[calc(100dvh-3.75rem)] items-center overflow-hidden border-b border-border-subtle bg-gradient-to-br from-[#f6fbf9] via-[#eef8f4] to-[#dcf1e8]">
        {/* Background Layer (z-0): Decorative Mint Circle and Bottom Wave */}
        <div
          aria-hidden="true"
          className="hidden sm:block pointer-events-none absolute right-[7%] top-1/2 z-0 -translate-y-1/2 h-[400px] w-[400px] rounded-full bg-[#c5ebd9]/75 lg:h-[490px] lg:w-[490px]"
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 160"
          preserveAspectRatio="none"
          className="pointer-events-none absolute bottom-0 left-0 right-0 z-0 h-32 w-full sm:h-40"
        >
          <path
            d="M0,64 C280,10 520,120 860,72 C1140,32 1320,88 1440,54 L1440,160 L0,160 Z"
            fill="#ccece0"
            fillOpacity="0.85"
          />
        </svg>

        {/* Doctor image (z-10) blended into mint background */}
        <img
          src="/images/hero-doctor.jpg"
          alt="Medexa healthcare doctor holding a digital prescription tablet"
          className="hidden sm:block pointer-events-none absolute inset-0 z-10 h-full w-full object-cover object-right-top mix-blend-multiply [mask-image:linear-gradient(to_right,transparent_0%,transparent_28%,black_52%,black_100%)]"
        />

        {/* Crisp + Medical Crosses (z-15) framed in open space around the doctor */}
        <div aria-hidden="true" className="hidden sm:block pointer-events-none absolute inset-0 z-15 text-[#4ca98a]/65">
          <span className="absolute right-[37%] top-[16%] text-3xl font-bold select-none">+</span>
          <span className="absolute right-[40%] top-[44%] text-2xl font-bold select-none">+</span>
          <span className="absolute right-[4%] top-[20%] text-2xl font-bold select-none">+</span>
          <span className="absolute right-[4%] bottom-[35%] text-xl font-bold select-none">+</span>
        </div>

        {/* Foreground Content Layer (z-20) */}
        <div className="relative z-20 mx-auto w-full max-w-7xl px-4 pt-14 pb-12 sm:px-6 lg:pt-20 lg:pb-14">
          <div className="max-w-xl">
            <h1 className="text-4xl font-bold tracking-tight text-ink-primary sm:text-5xl lg:text-[2.75rem] lg:leading-[1.15]">
              Your trusted
              <span className="mt-1.5 block text-5xl font-extrabold text-[#046c4e] sm:text-6xl lg:text-[3.65rem] lg:leading-[1.08]">
                online pharmacy
              </span>
              <span className="mt-2 block text-2xl font-bold text-ink-primary sm:text-3xl lg:text-[2.05rem] lg:leading-[1.2]">
                for genuine medicines &amp; wellness care.
              </span>
            </h1>

            {/* Pill Search Bar */}
            <search className="mt-8">
              <form
                onSubmit={handleSearch}
                className="flex flex-col gap-2 rounded-full border border-border-subtle bg-white p-1.5 shadow-[var(--medexa-shadow-md)] sm:flex-row sm:items-center"
              >
                <label htmlFor="hero-medicine-search" className="visually-hidden">
                  Search medicines by name, brand, or composition
                </label>
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted"
                    aria-hidden="true"
                  />
                  <input
                    id="hero-medicine-search"
                    name="q"
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search medicines, health products, or brands..."
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    className="w-full min-h-11 rounded-full bg-transparent ps-11 pe-4 text-sm sm:text-base text-ink-primary placeholder:text-ink-muted focus:outline-none"
                  />
                </div>
                <Button
                  type="submit"
                  size="md"
                  className="rounded-full px-6"
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Search
                </Button>
              </form>
            </search>

            {/* 2 Pill Hero Buttons: Explore Medicine & Customer Support */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link to={ROUTES.MEDICINES}>
                <Button
                  variant="primary"
                  size="md"
                  className="rounded-full px-5 shadow-sm"
                  leftIcon={<Pill className="h-4 w-4" />}
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Explore Medicine
                </Button>
              </Link>
              <Link to={ROUTES.CONTACT}>
                <Button
                  variant="outline"
                  size="md"
                  className="rounded-full bg-white px-5 shadow-xs"
                  leftIcon={<Headset className="h-4 w-4" />}
                >
                  Customer Support
                </Button>
              </Link>
            </div>

            {/* Pincode Delivery Check Card */}
            <form
              onSubmit={handlePostalCheck}
              className="mt-5 flex flex-col gap-2 rounded-2xl border border-border-subtle bg-white/95 p-3 shadow-[var(--medexa-shadow-sm)] sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-ink-primary shrink-0 px-1">
                <MapPin className="h-4 w-4 text-[#046c4e]" aria-hidden="true" />
                <span>Check Delivery:</span>
              </div>
              <label htmlFor="home-postal-check" className="visually-hidden">
                Postal code
              </label>
              <input
                id="home-postal-check"
                type="text"
                inputMode="numeric"
                autoComplete="postal-code"
                value={postalInput}
                onChange={(e) => setPostalInput(e.target.value)}
                placeholder="Enter pincode (e.g. 560038)"
                className="min-h-9 flex-1 rounded-xl border border-border-subtle bg-surface-soft px-3 text-sm text-ink-primary placeholder:text-ink-muted focus:border-brand-600 focus:outline-none"
              />
              <Button type="submit" size="sm" variant="outline" className="rounded-xl" loading={zoneCheckMutation.isPending}>
                Verify Pincode
              </Button>
            </form>

            {zoneResult && (
              <div className="mt-3 rounded-xl border border-border-subtle bg-white/95 p-3 text-xs shadow-xs">
                {zoneResult.serviceable ? (
                  <div className="space-y-1">
                    <p className="font-semibold text-brand-800">
                      {zoneResult.pharmacyCount}{' '}
                      {zoneResult.pharmacyCount === 1 ? 'pharmacy delivers' : 'pharmacies deliver'} to{' '}
                      {zoneResult.postalCode}:
                    </p>
                    <ul className="space-y-0.5 text-ink-secondary">
                      {zoneResult.zones.slice(0, 3).map((z) => (
                        <li key={`${z.pharmacyId}-${z.postalCode}`}>
                          • {z.pharmacyName} — Fee ₹{z.deliveryFee.toFixed(2)}, Min ₹
                          {z.minOrderAmount.toFixed(2)} (~{z.estimatedDeliveryMinutes} min)
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className="text-ink-secondary">
                    No active pharmacy delivery zone currently covers pincode{' '}
                    <span className="font-semibold">{zoneResult.postalCode}</span>.
                  </p>
                )}
              </div>
            )}

            {/* Compact Bottom-Left Trust Highlights */}
            <div className="mt-7 flex flex-wrap items-center gap-5 sm:gap-7">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-6 w-6 fill-[#046c4e] text-white shrink-0" aria-hidden="true" />
                <span className="text-xs font-medium leading-tight text-[#046c4e]">
                  Genuine
                  <br />
                  Medicines
                </span>
              </div>

              <div aria-hidden="true" className="hidden sm:block h-7 w-px bg-[#046c4e]/20" />

              <div className="flex items-center gap-2.5">
                <Truck className="h-6 w-6 text-[#046c4e] shrink-0" aria-hidden="true" />
                <span className="text-xs font-medium leading-tight text-[#046c4e]">
                  Fast &amp; Reliable
                  <br />
                  Delivery
                </span>
              </div>

              <div aria-hidden="true" className="hidden sm:block h-7 w-px bg-[#046c4e]/20" />

              <div className="flex items-center gap-2.5">
                <Headset className="h-6 w-6 text-[#046c4e] shrink-0" aria-hidden="true" />
                <span className="text-xs font-medium leading-tight text-[#046c4e]">
                  24/7 Customer
                  <br />
                  Support
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Medicine Categories from Backend */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-ink-primary">Shop by Therapeutic Category</h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Active catalog categories maintained by Medexa operations.
            </p>
          </div>
          <Link to={ROUTES.MEDICINES} className="text-sm font-semibold text-brand-700 hover:underline">
            Explore full catalog →
          </Link>
        </div>

        {homeQuery.isError ? (
          <AlertBanner
            className="mt-5"
            variant="warning"
            title="Live Catalog Unavailable"
            description="Start Medexa-Backend to load approved categories, medicines, and verified pharmacies."
          />
        ) : homeData && homeData.categories.length > 0 ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {homeData.categories.slice(0, 8).map((category) => {
              const catImg = resolveMediaUrl(category.imageUrl);
              return (
                <Link
                  key={category.id}
                  to={`${ROUTES.MEDICINES}?categoryId=${category.id}`}
                  className="group block"
                >
                  <Card className="h-full transition-colors group-hover:border-brand-600">
                    <div className="flex items-center gap-3">
                      {catImg ? (
                        <img
                          src={catImg}
                          alt={category.name}
                          className="h-11 w-11 rounded-[var(--medexa-radius-md)] object-cover border border-border-subtle"
                        />
                      ) : (
                        <div className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--medexa-radius-md)] bg-brand-100 text-brand-700">
                          <FolderTree className="h-5 w-5" aria-hidden="true" />
                        </div>
                      )}
                      <div>
                        <p className="font-semibold text-ink-primary group-hover:text-brand-800">
                          {category.name}
                        </p>
                        {category.description && (
                          <p className="text-xs text-ink-muted line-clamp-1">{category.description}</p>
                        )}
                      </div>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        ) : (
          <Card className="mt-5 bg-surface-soft text-sm text-ink-secondary">
            Categories added by platform admins appear here automatically.
          </Card>
        )}
      </section>

      {/* Popular Medicines Section */}
      {homeData && homeData.popularMedicines.length > 0 && (
        <section className="border-t border-border-subtle bg-surface-soft">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-ink-primary">Available Stock Favorites</h2>
                <p className="mt-1 text-sm text-ink-secondary">
                  In-stock approved medicines sorted by verified batch availability.
                </p>
              </div>
              <Link
                to={`${ROUTES.MEDICINES}?inStock=true`}
                className="text-sm font-semibold text-brand-700 hover:underline"
              >
                View all in-stock →
              </Link>
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {homeData.popularMedicines.slice(0, 4).map((med) => (
                <MedicineProductCard
                  key={med.id}
                  medicine={med}
                  onQuickAdd={handleQuickAdd}
                  onToggleWishlist={handleWishlist}
                  wishlisted={wishlistIds.has(med.id)}
                  busy={addToCartMutation.isPending || toggleWishlistMutation.isPending}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Health & Wellness (OTC Essentials) Section */}
      {homeData && homeData.wellnessMedicines.length > 0 && (
        <section className="border-t border-border-subtle">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-ink-primary">Health &amp; Wellness Essentials (OTC)</h2>
                <p className="mt-1 text-sm text-ink-secondary">
                  Non-prescription everyday wellness, hydration, and supportive care products.
                </p>
              </div>
              <Link
                to={`${ROUTES.MEDICINES}?rx=OTC`}
                className="text-sm font-semibold text-brand-700 hover:underline"
              >
                Browse OTC catalog →
              </Link>
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {homeData.wellnessMedicines.slice(0, 4).map((med) => (
                <MedicineProductCard
                  key={med.id}
                  medicine={med}
                  onQuickAdd={handleQuickAdd}
                  onToggleWishlist={handleWishlist}
                  wishlisted={wishlistIds.has(med.id)}
                  busy={addToCartMutation.isPending || toggleWishlistMutation.isPending}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Recently Added Medicines */}
      {homeData && homeData.recentMedicines.length > 0 && (
        <section className="border-t border-border-subtle bg-surface-soft">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-ink-primary">Recently Added Medicines</h2>
                <p className="mt-1 text-sm text-ink-secondary">
                  Latest pharmacist-verified listings published to the catalog.
                </p>
              </div>
              <Link to={ROUTES.MEDICINES} className="text-sm font-semibold text-brand-700 hover:underline">
                View newest →
              </Link>
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {homeData.recentMedicines.slice(0, 4).map((med) => (
                <MedicineProductCard
                  key={med.id}
                  medicine={med}
                  onQuickAdd={handleQuickAdd}
                  onToggleWishlist={handleWishlist}
                  wishlisted={wishlistIds.has(med.id)}
                  busy={addToCartMutation.isPending || toggleWishlistMutation.isPending}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Authenticated Customer Recently Viewed */}
      {isCustomer && recentlyViewedQuery.data && recentlyViewedQuery.data.length > 0 && (
        <section className="border-t border-border-subtle">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
            <h2 className="text-xl font-bold text-ink-primary">Recently Viewed by You</h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Resume inspecting medicines from your recent browsing history.
            </p>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {recentlyViewedQuery.data.slice(0, 4).map((med) => (
                <MedicineProductCard
                  key={med.id}
                  medicine={med}
                  onQuickAdd={handleQuickAdd}
                  onToggleWishlist={handleWishlist}
                  wishlisted={wishlistIds.has(med.id)}
                  busy={addToCartMutation.isPending || toggleWishlistMutation.isPending}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Verified Partner Pharmacies & Trust Pillars */}
      <section className="border-t border-border-subtle bg-surface-soft">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-ink-primary">Verified Dispensing Pharmacies</h2>
              <p className="mt-1 text-sm text-ink-secondary">
                Licensed partner pharmacies active on Medexa with published delivery zone rules.
              </p>
            </div>
            <Link to={ROUTES.PHARMACIES} className="text-sm font-semibold text-brand-700 hover:underline">
              All Verified Pharmacies →
            </Link>
          </div>

          {homeData && homeData.verifiedPharmacies.length > 0 && (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {homeData.verifiedPharmacies.map((pharmacy) => (
                <Card key={pharmacy.id} className="flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="brand">Verified Partner</Badge>
                      <span className="text-xs text-ink-muted">
                        {pharmacy.city}, {pharmacy.state}
                      </span>
                    </div>
                    <h3 className="mt-3 text-base font-bold text-ink-primary">{pharmacy.pharmacyName}</h3>
                    <p className="mt-1 text-xs text-ink-secondary">
                      Postal Base: {pharmacy.postalCode} •{' '}
                      {pharmacy.deliveryZones.length} active delivery zone(s)
                    </p>
                  </div>
                  <Link to={`${ROUTES.MEDICINES}?pharmacyId=${pharmacy.id}`} className="mt-4 block">
                    <Button variant="outline" size="sm" fullWidth>
                      View Pharmacy Catalog
                    </Button>
                  </Link>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      <Modal
        open={rxGuideOpen}
        onClose={() => setRxGuideOpen(false)}
        title="Prescription &amp; Dispensing Compliance"
        description="Clinical safeguards enforced on Medexa."
        footer={
          <Button variant="primary" onClick={() => setRxGuideOpen(false)}>
            Understood
          </Button>
        }
      >
        <ul className="space-y-2.5 text-sm text-ink-secondary">
          <li>• Only verified active pharmacies with non-expired retail drug licenses dispense orders.</li>
          <li>• Schedule H, H1, and X products require an approved, unexpired prescription.</li>
          <li>• Medexa never performs automatic substitution of prescribed medications.</li>
          <li>• FEFO batch allocation reserves earliest-expiry stock safely with database locking.</li>
        </ul>
      </Modal>
    </div>
  );
}
