import { apiClient, unwrapApiResponse } from '@/lib/apiClient';
import type { ApiResponse, PageMeta } from '@/types/api';

export type DiscountType = 'PERCENTAGE' | 'FLAT';

export interface CouponRecord {
  id: number;
  code: string;
  description: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount: number | null;
  validFrom: string;
  validUntil: string;
  usageLimit: number | null;
  maxUsesPerCustomer: number | null;
  usedCount: number;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CouponPayload {
  code: string;
  description: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount?: number | null;
  validFrom: string;
  validUntil: string;
  usageLimit?: number | null;
  maxUsesPerCustomer?: number | null;
  active: boolean;
}

export interface ListCouponsParams {
  active?: boolean;
  q?: string;
  page?: number;
  size?: number;
}

export interface PagedCoupons {
  items: CouponRecord[];
  pagination?: PageMeta;
}

async function unwrapPagedCoupons(promise: Promise<{ data: ApiResponse<CouponRecord[]> }>): Promise<PagedCoupons> {
  const res = await promise;
  if (!res.data.success || !res.data.data) {
    throw new Error(res.data.error?.message || res.data.message || 'Failed to load coupons');
  }
  return {
    items: res.data.data,
    pagination: res.data.meta?.pagination,
  };
}

export async function listCoupons(params?: ListCouponsParams): Promise<PagedCoupons> {
  return unwrapPagedCoupons(apiClient.get<ApiResponse<CouponRecord[]>>('/admin/coupons', { params }));
}

export async function createCoupon(payload: CouponPayload): Promise<CouponRecord> {
  return unwrapApiResponse(apiClient.post<ApiResponse<CouponRecord>>('/admin/coupons', payload));
}

export async function updateCoupon(couponId: number, payload: CouponPayload): Promise<CouponRecord> {
  return unwrapApiResponse(apiClient.put<ApiResponse<CouponRecord>>(`/admin/coupons/${couponId}`, payload));
}
