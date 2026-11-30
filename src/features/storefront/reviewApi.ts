import { apiClient, unwrapApiResponse } from '@/lib/apiClient';
import type { ApiResponse, PageMeta } from '@/types/api';

export type CustomerReviewStatus = 'PENDING' | 'APPROVED';

export interface CustomerReviewRecord {
  id: number;
  orderId: number;
  orderNumber?: string;
  customerId: number;
  customerName: string;
  pharmacyId: number;
  pharmacyName: string;
  rating: number;
  title?: string | null;
  comment: string;
  approved: boolean;
  status: CustomerReviewStatus;
  createdAt: string;
}

export interface SubmitReviewPayload {
  orderId: number;
  rating: number;
  title?: string;
  comment: string;
}

export interface PagedReviews {
  items: CustomerReviewRecord[];
  pagination?: PageMeta;
}

function mapReview(raw: Omit<CustomerReviewRecord, 'status'>): CustomerReviewRecord {
  return {
    ...raw,
    status: raw.approved ? 'APPROVED' : 'PENDING',
  };
}

async function unwrapPagedReviews(
  promise: Promise<{ data: ApiResponse<Omit<CustomerReviewRecord, 'status'>[]> }>
): Promise<PagedReviews> {
  const res = await promise;
  if (!res.data.success || !res.data.data) {
    throw new Error(res.data.error?.message || res.data.message || 'Failed to fetch reviews');
  }
  return {
    items: res.data.data.map(mapReview),
    pagination: res.data.meta?.pagination,
  };
}

export async function submitReview(payload: SubmitReviewPayload): Promise<CustomerReviewRecord> {
  const raw = await unwrapApiResponse(
    apiClient.post<ApiResponse<Omit<CustomerReviewRecord, 'status'>>>('/customer/reviews', payload)
  );
  return mapReview(raw);
}

export async function listMyReviews(params?: { page?: number; size?: number }): Promise<PagedReviews> {
  return unwrapPagedReviews(
    apiClient.get<ApiResponse<Omit<CustomerReviewRecord, 'status'>[]>>('/customer/reviews', { params })
  );
}

export async function listPharmacyReviews(
  pharmacyId: number,
  params?: { page?: number; size?: number }
): Promise<PagedReviews> {
  return unwrapPagedReviews(
    apiClient.get<ApiResponse<Omit<CustomerReviewRecord, 'status'>[]>>(
      `/public/pharmacies/${pharmacyId}/reviews`,
      { params }
    )
  );
}
