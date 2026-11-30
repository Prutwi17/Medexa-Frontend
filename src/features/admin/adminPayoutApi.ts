import { apiClient, unwrapApiResponse } from '@/lib/apiClient';
import type { ApiResponse, PageMeta } from '@/types/api';

export type PayoutStatus = 'PENDING' | 'APPROVED' | 'PAID' | 'REJECTED';

export interface PayoutRecord {
  id: number;
  payoutReference: string;
  pharmacyId: number;
  pharmacyName: string;
  periodStart: string;
  periodEnd: string;
  totalSales: number;
  platformCommission: number;
  refundAdjustments: number;
  netPayable: number;
  status: PayoutStatus;
  paymentReference?: string | null;
  paymentMethod?: string | null;
  approvedBy?: number | null;
  approvedAt?: string | null;
  paidAt?: string | null;
  notes?: string | null;
  createdAt: string;
}

export interface ListPayoutsParams {
  status?: PayoutStatus;
  pharmacyId?: number;
  page?: number;
  size?: number;
}

export interface GeneratePayoutPayload {
  pharmacyId: number;
  periodStart: string;
  periodEnd: string;
  notes?: string;
}

export interface MarkPayoutPaidPayload {
  paymentReference: string;
  paymentMethod?: string;
  notes?: string;
}

export interface PagedPayouts {
  items: PayoutRecord[];
  pagination?: PageMeta;
}

async function unwrapPagedPayouts(promise: Promise<{ data: ApiResponse<PayoutRecord[]> }>): Promise<PagedPayouts> {
  const res = await promise;
  if (!res.data.success || !res.data.data) {
    throw new Error(res.data.error?.message || res.data.message || 'Failed to load payouts');
  }
  return {
    items: res.data.data,
    pagination: res.data.meta?.pagination,
  };
}

export async function listPayouts(params?: ListPayoutsParams): Promise<PagedPayouts> {
  return unwrapPagedPayouts(apiClient.get<ApiResponse<PayoutRecord[]>>('/admin/payouts', { params }));
}

export async function generatePayout(payload: GeneratePayoutPayload): Promise<PayoutRecord> {
  return unwrapApiResponse(apiClient.post<ApiResponse<PayoutRecord>>('/admin/payouts/generate', payload));
}

export async function approvePayout(
  payoutId: number,
  notes?: string,
  approved = true
): Promise<PayoutRecord> {
  return unwrapApiResponse(
    apiClient.post<ApiResponse<PayoutRecord>>(`/admin/payouts/${payoutId}/approve`, {
      approved,
      ...(notes ? { notes } : {}),
    })
  );
}

export async function markPayoutPaid(payoutId: number, payload: MarkPayoutPaidPayload): Promise<PayoutRecord> {
  return unwrapApiResponse(
    apiClient.post<ApiResponse<PayoutRecord>>(`/admin/payouts/${payoutId}/mark-paid`, payload)
  );
}
