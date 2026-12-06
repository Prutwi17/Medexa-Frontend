import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { MedicineProductCard } from '@/components/storefront/MedicineProductCard';
import { AlertBanner, Button, Card, PageLoader } from '@/components/ui';
import { ROUTES } from '@/config/routes';
import { storefrontApi } from '@/features/storefront/storefrontApi';
import {
  useAddToCartMutation,
  useToggleWishlistMutation,
  WISHLIST_QUERY_KEY,
} from '@/features/storefront/useStorefrontSync';
import { normalizeApiError } from '@/lib/errorHandler';

export function CustomerWishlistPage() {
  const wishlistQuery = useQuery({
    queryKey: WISHLIST_QUERY_KEY,
    queryFn: storefrontApi.listWishlist,
  });

  const addToCartMutation = useAddToCartMutation();
  const removeMutation = useToggleWishlistMutation();

  if (wishlistQuery.isLoading) {
    return <PageLoader message="Loading your saved medicines..." />;
  }

  if (wishlistQuery.isError) {
    return (
      <AlertBanner
        variant="error"
        title="Unable to load wishlist"
        description={normalizeApiError(wishlistQuery.error).message}
      />
    );
  }

  const entries = wishlistQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink-primary">Wishlist</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Your saved medicines for quick reordering.
          </p>
        </div>
        <Link to={ROUTES.MEDICINES}>
          <Button variant="outline" size="sm">
            Browse Medicines
          </Button>
        </Link>
      </div>

      {entries.length === 0 ? (
        <Card className="py-14 text-center">
          <Heart className="mx-auto h-10 w-10 text-ink-muted" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-semibold text-ink-primary">No saved medicines yet</h2>
          <p className="mt-1 text-sm text-ink-secondary">
            Click the heart icon on any medicine in the catalog to save it here.
          </p>
          <Link to={ROUTES.MEDICINES} className="mt-4 inline-block">
            <Button>Browse Catalog</Button>
          </Link>
        </Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {entries.map((entry) => (
            <MedicineProductCard
              key={entry.wishlistItemId}
              medicine={entry.medicine}
              wishlisted
              busy={addToCartMutation.isPending}
              onQuickAdd={(med) => addToCartMutation.mutate({ medicine: med, quantity: 1 })}
              onToggleWishlist={(med) => removeMutation.mutate(med)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
