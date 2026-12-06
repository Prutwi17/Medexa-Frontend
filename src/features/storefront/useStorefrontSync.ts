import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNotifications } from '@/components/ui/NotificationContext';
import { storefrontApi } from '@/features/storefront/storefrontApi';
import { normalizeApiError } from '@/lib/errorHandler';
import type { PublicMedicine } from '@/types/catalog';
import type { CartSummary, WishlistEntry } from '@/types/storefront';

export const CART_DEFAULT_QUERY_KEY = ['customer', 'cart', 'default'] as const;
export const WISHLIST_QUERY_KEY = ['customer', 'wishlist'] as const;

export function useCustomerNavCounts(enabled: boolean) {
  const cartQuery = useQuery({
    queryKey: CART_DEFAULT_QUERY_KEY,
    queryFn: () => storefrontApi.getCart(),
    enabled,
  });

  const wishlistQuery = useQuery({
    queryKey: WISHLIST_QUERY_KEY,
    queryFn: storefrontApi.listWishlist,
    enabled,
  });

  const wishlist = wishlistQuery.data ?? [];
  return {
    cartCount: cartQuery.data?.totalItemCount ?? 0,
    wishlistCount: wishlist.length,
    wishlist,
    wishlistIds: new Set(wishlist.map((entry) => entry.medicine.id)),
  };
}

export function syncCartCache(
  queryClient: ReturnType<typeof useQueryClient>,
  updatedCart: CartSummary
) {
  queryClient.setQueryData(CART_DEFAULT_QUERY_KEY, updatedCart);
  void queryClient.invalidateQueries({ queryKey: ['customer', 'cart'] });
}

export function useAddToCartMutation(customMessage?: string) {
  const queryClient = useQueryClient();
  const { notify } = useNotifications();

  return useMutation({
    mutationFn: (payload: {
      medicine: PublicMedicine;
      quantity?: number;
      prescriptionId?: number;
    }) =>
      storefrontApi.addToCart({
        medicineId: payload.medicine.id,
        quantity: payload.quantity ?? 1,
        prescriptionId: payload.prescriptionId,
      }),
    onSuccess: (updatedCart, vars) => {
      syncCartCache(queryClient, updatedCart);
      notify({
        variant: 'success',
        title: 'Added to Cart',
        message: customMessage ?? vars.medicine.name,
      });
    },
    onError: (err) => {
      notify({
        variant: 'error',
        title: 'Unable to Add to Cart',
        message: normalizeApiError(err).message,
      });
    },
  });
}

export function useToggleWishlistMutation() {
  const queryClient = useQueryClient();
  const { notify } = useNotifications();

  return useMutation({
    mutationFn: async (medicine: PublicMedicine) => {
      const current = queryClient.getQueryData<WishlistEntry[]>(WISHLIST_QUERY_KEY) ?? [];
      const wasSaved = current.some((entry) => entry.medicine.id === medicine.id);
      if (wasSaved) {
        await storefrontApi.removeFromWishlist(medicine.id);
        return { saved: false as const, medicine, entry: null };
      }
      const entry = await storefrontApi.addToWishlist(medicine.id);
      return { saved: true as const, medicine, entry };
    },
    onMutate: async (medicine) => {
      await queryClient.cancelQueries({ queryKey: WISHLIST_QUERY_KEY });
      const previous = queryClient.getQueryData<WishlistEntry[]>(WISHLIST_QUERY_KEY) ?? [];
      const wasSaved = previous.some((entry) => entry.medicine.id === medicine.id);

      const next: WishlistEntry[] = wasSaved
        ? previous.filter((entry) => entry.medicine.id !== medicine.id)
        : [
            {
              wishlistItemId: -Date.now(),
              savedAt: new Date().toISOString(),
              medicine,
            },
            ...previous,
          ];

      queryClient.setQueryData<WishlistEntry[]>(WISHLIST_QUERY_KEY, next);
      return { previous };
    },
    onError: (err, _medicine, context) => {
      if (context?.previous) {
        queryClient.setQueryData<WishlistEntry[]>(WISHLIST_QUERY_KEY, context.previous);
      }
      notify({
        variant: 'error',
        title: 'Wishlist Update Failed',
        message: normalizeApiError(err).message,
      });
    },
    onSuccess: (result) => {
      if (result.saved && result.entry) {
        queryClient.setQueryData<WishlistEntry[]>(WISHLIST_QUERY_KEY, (prev = []) => {
          const withoutTemp = prev.filter((item) => item.medicine.id !== result.medicine.id);
          return [result.entry!, ...withoutTemp];
        });
      }
      notify({
        variant: result.saved ? 'success' : 'info',
        title: result.saved ? 'Saved to Wishlist' : 'Removed from Wishlist',
        message: result.medicine.name,
      });
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: WISHLIST_QUERY_KEY });
    },
  });
}
