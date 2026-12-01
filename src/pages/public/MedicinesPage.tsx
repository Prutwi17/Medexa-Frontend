import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, FileCheck2, Filter, Pill, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { MedicineProductCard } from '@/components/storefront/MedicineProductCard';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  Input,
  Select,
} from '@/components/ui';
import { useNotifications } from '@/components/ui/NotificationContext';
import { ROUTES } from '@/config/routes';
import { useAuth } from '@/features/auth/AuthContext';
import { catalogApi } from '@/features/catalog/catalogApi';
import { storefrontApi } from '@/features/storefront/storefrontApi';
import { useDebounce } from '@/hooks/useDebounce';
import { normalizeApiError } from '@/lib/errorHandler';
import type { PublicMedicine } from '@/types/catalog';

function MedicineCardSkeleton() {
  return (
    <div className="animate-pulse rounded-[var(--medexa-radius-lg)] border border-border-subtle bg-surface-canvas p-4 space-y-3">
      <div className="aspect-[4/3] w-full rounded-[var(--medexa-radius-md)] bg-surface-soft" />
      <div className="flex justify-between gap-2">
        <div className="h-4 w-20 rounded bg-surface-soft" />
        <div className="h-4 w-14 rounded bg-surface-soft" />
      </div>
      <div className="h-5 w-3/4 rounded bg-surface-soft" />
      <div className="h-3 w-1/2 rounded bg-surface-soft" />
      <div className="pt-3 border-t border-border-subtle flex justify-between items-center">
        <div className="h-6 w-16 rounded bg-surface-soft" />
        <div className="h-8 w-20 rounded bg-surface-soft" />
      </div>
    </div>
  );
}

export function MedicinesPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { notify } = useNotifications();
  const { isAuthenticated, user } = useAuth();
  const isCustomer = isAuthenticated && user?.role === 'CUSTOMER';

  const [searchParams, setSearchParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState(searchParams.get('q') ?? '');
  const [categoryId, setCategoryId] = useState(searchParams.get('categoryId') ?? '');
  const [brand, setBrand] = useState(searchParams.get('brand') ?? '');
  const [pharmacyId] = useState(searchParams.get('pharmacyId') ?? '');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') ?? '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') ?? '');
  const [rxFilter, setRxFilter] = useState(searchParams.get('rx') ?? 'ALL');
  const [inStockOnly, setInStockOnly] = useState(searchParams.get('inStock') === 'true');
  const [sort, setSort] = useState(searchParams.get('sort') ?? 'createdAt,desc');
  const [page, setPage] = useState(Number(searchParams.get('page') ?? '0') || 0);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const debouncedSearch = useDebounce(searchInput, 250);

  const categoriesQuery = useQuery({
    queryKey: ['public', 'categories'],
    queryFn: catalogApi.listPublicCategories,
  });

  const brandsQuery = useQuery({
    queryKey: ['public', 'brands'],
    queryFn: catalogApi.listPublicBrands,
  });

  const wishlistQuery = useQuery({
    queryKey: ['customer', 'wishlist'],
    queryFn: storefrontApi.listWishlist,
    enabled: isCustomer,
  });

  const medicinesQuery = useQuery({
    queryKey: [
      'public',
      'medicines',
      { debouncedSearch, categoryId, brand, pharmacyId, minPrice, maxPrice, rxFilter, inStockOnly, sort, page },
    ],
    queryFn: () =>
      catalogApi.searchPublicMedicines({
        q: debouncedSearch.trim() || undefined,
        categoryId: categoryId ? Number(categoryId) : undefined,
        brand: brand || undefined,
        pharmacyId: pharmacyId ? Number(pharmacyId) : undefined,
        minPrice: minPrice ? Number(minPrice) : undefined,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        inStockOnly,
        prescriptionRequired:
          rxFilter === 'RX' ? true : rxFilter === 'OTC' ? false : undefined,
        sort,
        page,
        size: 16,
      }),
  });

  const addToCartMutation = useMutation({
    mutationFn: (med: PublicMedicine) => storefrontApi.addToCart({ medicineId: med.id, quantity: 1 }),
    onSuccess: (_cart, med) => {
      void queryClient.invalidateQueries({ queryKey: ['customer', 'cart'] });
      notify({ variant: 'success', title: 'Added to Cart', message: med.name });
    },
    onError: (err) => {
      notify({ variant: 'error', title: 'Unable to Add', message: normalizeApiError(err).message });
    },
  });

  const wishlistMutation = useMutation({
    mutationFn: async (med: PublicMedicine) => {
      const saved = wishlistIds.has(med.id);
      if (saved) {
        await storefrontApi.removeFromWishlist(med.id);
        return { saved: false, name: med.name };
      }
      await storefrontApi.addToWishlist(med.id);
      return { saved: true, name: med.name };
    },
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: ['customer', 'wishlist'] });
      notify({
        variant: 'success',
        title: res.saved ? 'Saved to Wishlist' : 'Removed from Wishlist',
        message: res.name,
      });
    },
    onError: (err) => {
      notify({ variant: 'error', title: 'Wishlist Update Failed', message: normalizeApiError(err).message });
    },
  });

  const wishlistIds = new Set((wishlistQuery.data ?? []).map((entry) => entry.medicine.id));

  const syncParams = (nextPage = 0) => {
    const next = new URLSearchParams();
    if (searchInput.trim()) next.set('q', searchInput.trim());
    if (categoryId) next.set('categoryId', categoryId);
    if (brand) next.set('brand', brand);
    if (minPrice) next.set('minPrice', minPrice);
    if (maxPrice) next.set('maxPrice', maxPrice);
    if (rxFilter !== 'ALL') next.set('rx', rxFilter);
    if (inStockOnly) next.set('inStock', 'true');
    if (sort !== 'createdAt,desc') next.set('sort', sort);
    if (nextPage > 0) next.set('page', String(nextPage));
    setSearchParams(next);
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setPage(0);
    syncParams(0);
  };

  const resetFilters = () => {
    setSearchInput('');
    setCategoryId('');
    setBrand('');
    setMinPrice('');
    setMaxPrice('');
    setRxFilter('ALL');
    setInStockOnly(false);
    setSort('createdAt,desc');
    setPage(0);
    setSearchParams(new URLSearchParams());
  };

  const handleQuickAdd = (med: PublicMedicine) => {
    if (!isCustomer) {
      navigate(ROUTES.LOGIN);
      return;
    }
    if (med.prescriptionRequired) {
      navigate(`/medicines/${med.slug}`);
      return;
    }
    addToCartMutation.mutate(med);
  };

  const handleToggleWishlist = (med: PublicMedicine) => {
    if (!isCustomer) {
      navigate(ROUTES.LOGIN);
      return;
    }
    wishlistMutation.mutate(med);
  };

  const items = medicinesQuery.data?.items ?? [];
  const pagination = medicinesQuery.data?.pagination;
  const categories = categoriesQuery.data ?? [];
  const brands = brandsQuery.data ?? [];
  const hasActiveFilters = Boolean(
    searchInput.trim() || categoryId || brand || minPrice || maxPrice || rxFilter !== 'ALL' || inStockOnly
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border-subtle pb-5">
        <div>
          <Badge variant="brand">Verified Pharmacy Catalog</Badge>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-ink-primary">All Medicines</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Browse approved OTC and prescription medicines stocked by licensed partner pharmacies.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="lg:hidden"
            leftIcon={<Filter className="h-4 w-4" />}
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
          >
            {mobileFiltersOpen ? 'Hide Filters' : 'Filters'}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            leftIcon={<FileCheck2 className="h-4 w-4" />}
            onClick={() => navigate(ROUTES.CUSTOMER_PRESCRIPTIONS)}
          >
            Upload Prescription
          </Button>
        </div>
      </div>

      {/* Category Quick Strip */}
      {categories.length > 0 && (
        <div
          id="categories"
          className="flex items-center gap-2 overflow-x-auto pb-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
        >
          <button
            type="button"
            onClick={() => {
              setCategoryId('');
              setPage(0);
            }}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              categoryId === ''
                ? 'border-brand-700 bg-brand-700 text-white'
                : 'border-border-subtle bg-surface-canvas text-ink-secondary hover:border-brand-600'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setCategoryId(String(cat.id));
                setPage(0);
              }}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                categoryId === String(cat.id)
                  ? 'border-brand-700 bg-brand-700 text-white'
                  : 'border-border-subtle bg-surface-canvas text-ink-secondary hover:border-brand-600'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      )}

      {/* Search + Sort Bar */}
      <Card className="p-4">
        <form onSubmit={handleSearchSubmit} className="grid gap-3 md:grid-cols-12 items-end">
          <div className="md:col-span-7">
            <Input
              label="Search Medicines"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(0);
              }}
              placeholder="Search by medicine name, generic, brand, or composition..."
              leftAddon={<Search className="h-4 w-4" />}
            />
          </div>
          <div className="md:col-span-3">
            <Select
              label="Sort By"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(0);
              }}
              options={[
                { value: 'createdAt,desc', label: 'Recently Added' },
                { value: 'name,asc', label: 'Name (A – Z)' },
                { value: 'name,desc', label: 'Name (Z – A)' },
                { value: 'sellingPrice,asc', label: 'Price: Low to High' },
                { value: 'sellingPrice,desc', label: 'Price: High to Low' },
                { value: 'totalAvailableQuantity,desc', label: 'Availability' },
              ]}
            />
          </div>
          <div className="md:col-span-2 flex gap-2">
            <Button type="submit" className="w-full">
              Search
            </Button>
          </div>
        </form>
      </Card>

      {/* Main Content: Sidebar Filters + Responsive Product Grid */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <aside
          aria-label="Catalog Filters"
          className={`w-full lg:w-72 shrink-0 lg:sticky lg:top-20 ${mobileFiltersOpen ? 'block' : 'hidden lg:block'}`}
        >
          <Card className="p-5 space-y-5">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <div className="flex items-center gap-2 font-semibold text-sm text-ink-primary">
                <SlidersHorizontal className="h-4 w-4 text-brand-700" aria-hidden="true" />
                <span>Filters</span>
              </div>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Clear all
                </button>
              )}
            </div>

            <Select
              label="Category"
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setPage(0);
              }}
              options={[
                { value: '', label: 'All Categories' },
                ...categories.map((c) => ({ value: String(c.id), label: c.name })),
              ]}
            />

            <Select
              label="Brand"
              value={brand}
              onChange={(e) => {
                setBrand(e.target.value);
                setPage(0);
              }}
              options={[
                { value: '', label: 'All Brands' },
                ...brands.map((b) => ({ value: b, label: b })),
              ]}
            />

            <Select
              label="Prescription Requirement"
              value={rxFilter}
              onChange={(e) => {
                setRxFilter(e.target.value);
                setPage(0);
              }}
              options={[
                { value: 'ALL', label: 'All (Rx & OTC)' },
                { value: 'OTC', label: 'Over-the-Counter (OTC)' },
                { value: 'RX', label: 'Prescription Required (Rx)' },
              ]}
            />

            <div className="grid grid-cols-2 gap-2">
              <Input
                label="Min ₹"
                type="number"
                min="0"
                value={minPrice}
                onChange={(e) => {
                  setMinPrice(e.target.value);
                  setPage(0);
                }}
                placeholder="0"
              />
              <Input
                label="Max ₹"
                type="number"
                min="0"
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(e.target.value);
                  setPage(0);
                }}
                placeholder="5000"
              />
            </div>

            <label className="flex items-center gap-2.5 text-sm font-medium text-ink-primary cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => {
                  setInStockOnly(e.target.checked);
                  setPage(0);
                }}
                className="h-4 w-4 accent-brand-700"
              />
              <span>In-stock medicines only</span>
            </label>

            {hasActiveFilters && (
              <Button type="button" variant="outline" size="sm" className="w-full" onClick={resetFilters}>
                Clear Filters
              </Button>
            )}
          </Card>
        </aside>

        {/* Product Grid Area */}
        <div className="flex-1 min-w-0 w-full space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
            <span>
              {medicinesQuery.isLoading
                ? 'Loading verified catalog...'
                : `Showing ${items.length} of ${pagination?.totalElements ?? items.length} matching medicines`}
            </span>
          </div>

          {medicinesQuery.isLoading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <MedicineCardSkeleton key={idx} />
              ))}
            </div>
          ) : medicinesQuery.isError ? (
            <AlertBanner
              variant="error"
              title="Unable to load medicine catalog"
              description={normalizeApiError(medicinesQuery.error).message}
              action={
                <Button size="sm" variant="outline" onClick={() => void medicinesQuery.refetch()}>
                  Retry
                </Button>
              }
            />
          ) : items.length === 0 ? (
            <Card className="py-12 text-center">
              <Pill className="mx-auto h-10 w-10 text-ink-muted" aria-hidden="true" />
              <h2 className="mt-3 text-lg font-semibold text-ink-primary">No matching medicines found</h2>
              <p className="mt-1 text-sm text-ink-secondary">
                Try clearing filters or searching by generic composition or brand name.
              </p>
              {hasActiveFilters && (
                <div className="mt-4">
                  <Button variant="outline" onClick={resetFilters}>
                    Clear All Filters
                  </Button>
                </div>
              )}
            </Card>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((medicine) => (
                  <MedicineProductCard
                    key={medicine.id}
                    medicine={medicine}
                    onQuickAdd={handleQuickAdd}
                    onToggleWishlist={handleToggleWishlist}
                    wishlisted={wishlistIds.has(medicine.id)}
                    busy={addToCartMutation.isPending || wishlistMutation.isPending}
                  />
                ))}
              </div>

              {pagination && pagination.totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-border-subtle pt-4">
                  <span className="text-xs text-ink-secondary">
                    Page {pagination.page + 1} of {pagination.totalPages} ({pagination.totalElements} medicines)
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={!pagination.hasPrevious}
                      onClick={() => {
                        const next = Math.max(0, page - 1);
                        setPage(next);
                        syncParams(next);
                      }}
                      leftIcon={<ChevronLeft className="h-4 w-4" />}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={!pagination.hasNext}
                      onClick={() => {
                        const next = page + 1;
                        setPage(next);
                        syncParams(next);
                      }}
                      rightIcon={<ChevronRight className="h-4 w-4" />}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
