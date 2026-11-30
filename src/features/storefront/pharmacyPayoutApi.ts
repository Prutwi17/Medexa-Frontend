import { apiClient } from '@/lib/apiClient';
import type { ApiResponse, PageMeta } from '@/types/api';

export type PharmacyPayoutStatus = 'PENDING' | 'APPROVED' | 'PAID' | 'REJECTED';

export interface PharmacyPayoutRecord {
  id: number;
  payoutReference: string;
  periodStart: string;
  periodEnd: string;
  totalSales: number;
  platformCommission: number;
  refundAdjustments: number;
  netPayable: number;
  status: PharmacyPayoutStatus;
  paymentReference?: string | null;
  paymentMethod?: string | null;
  paidAt?: string | null;
  notes?: string | null;
  createdAt: string;
}

export interface PagedPharmacyPayouts {
  items: PharmacyPayoutRecord[];
  pagination?: PageMeta;
}

export async function listMyPayouts(params?: {
  status?: PharmacyPayoutStatus;
  page?: number;
  size?: number;
}): Promise<PagedPharmacyPayouts> {
  const res = await apiClient.get<ApiResponse<PharmacyPayoutRecord[]>>('/pharmacy/payouts', { params });
  if (!res.data.success || !res.data.data) {
    throw new Error(res.data.error?.message || res.data.message || 'Failed to load pharmacy payouts');
  }
  return {
    items: res.data.data,
    pagination: res.data.meta?.pagination,
  };
}
