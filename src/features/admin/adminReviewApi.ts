import { apiClient, unwrapApiResponse } from '@/lib/apiClient';
import type { ApiResponse, PageMeta } from '@/types/api';

export type ReviewModerationStatus = 'PENDING' | 'APPROVED';

export interface AdminReviewRecord {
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
  verifiedPurchase?: boolean;
  approved: boolean;
  status: ReviewModerationStatus;
  createdAt: string;
}

export interface ModerateReviewPayload {
  approved: boolean;
  notes?: string;
}

export interface PagedAdminReviews {
  items: AdminReviewRecord[];
  pagination?: PageMeta;
}

function mapReview(raw: Omit<AdminReviewRecord, 'status'>): AdminReviewRecord {
  return {
    ...raw,
    status: raw.approved ? 'APPROVED' : 'PENDING',
  };
}

async function unwrapPagedReviews(
  promise: Promise<{ data: ApiResponse<Omit<AdminReviewRecord, 'status'>[]> }>
): Promise<PagedAdminReviews> {
  const res = await promise;
  if (!res.data.success || !res.data.data) {
    throw new Error(res.data.error?.message || res.data.message || 'Failed to load pending reviews');
  }
  return {
    items: res.data.data.map(mapReview),
    pagination: res.data.meta?.pagination,
  };
}

export async function listAdminReviews(params?: {
  approved?: boolean;
  page?: number;
  size?: number;
}): Promise<PagedAdminReviews> {
  return unwrapPagedReviews(
    apiClient.get<ApiResponse<Omit<AdminReviewRecord, 'status'>[]>>('/admin/reviews', {
      params,
    })
  );
}

export async function listPendingReviews(params?: { page?: number; size?: number }): Promise<PagedAdminReviews> {
  return listAdminReviews({ approved: false, ...params });
}

export async function moderateReview(
  reviewId: number,
  payload: ModerateReviewPayload
): Promise<AdminReviewRecord> {
  const raw = await unwrapApiResponse(
    apiClient.put<ApiResponse<Omit<AdminReviewRecord, 'status'>>>(`/admin/reviews/${reviewId}/moderate`, {
      approved: payload.approved,
      ...(payload.notes ? { notes: payload.notes } : {}),
    })
  );
  return mapReview(raw);
}
