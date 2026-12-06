import { apiClient, unwrapApiResponse } from '@/lib/apiClient';
import type { ApiResponse, PageMeta } from '@/types/api';

export type RiderStatementStatus = 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'PAID';

export interface RiderSalaryConfigRecord {
  id: number;
  riderId: number;
  riderName: string;
  baseMonthlySalary: number;
  perDeliveryIncentive: number;
  effectiveFrom: string;
  createdBy?: number | null;
  createdAt: string;
}

export interface RiderMonthlyStatementRecord {
  id: number;
  statementReference: string;
  riderId: number;
  riderName: string;
  statementYear: number;
  statementMonth: number;
  totalDeliveries: number;
  baseSalary: number;
  deliveryEarnings: number;
  incentiveTotal: number;
  bonusAmount: number;
  deductionsAmount: number;
  netPayable: number;
  status: RiderStatementStatus;
  approvedBy?: number | null;
  approvedAt?: string | null;
  paymentReference?: string | null;
  paidAt?: string | null;
  notes?: string | null;
  createdAt: string;
}

export async function listRiderSalaryConfigs(riderId: number): Promise<RiderSalaryConfigRecord[]> {
  return unwrapApiResponse(
    apiClient.get<ApiResponse<RiderSalaryConfigRecord[]>>(`/admin/riders/salary/configs/${riderId}`)
  );
}

export async function saveRiderSalaryConfig(payload: {
  riderId: number;
  baseMonthlySalary: number;
  perDeliveryIncentive: number;
  effectiveFrom?: string;
}): Promise<RiderSalaryConfigRecord> {
  return unwrapApiResponse(
    apiClient.post<ApiResponse<RiderSalaryConfigRecord>>('/admin/riders/salary/configs', payload)
  );
}

export async function listRiderStatements(params?: {
  riderId?: number;
  year?: number;
  month?: number;
  status?: RiderStatementStatus;
  page?: number;
  size?: number;
}): Promise<{ items: RiderMonthlyStatementRecord[]; pagination?: PageMeta }> {
  const res = await apiClient.get<ApiResponse<RiderMonthlyStatementRecord[]>>(
    '/admin/riders/salary/statements',
    { params }
  );
  if (!res.data.success || !res.data.data) {
    throw new Error(res.data.error?.message || res.data.message || 'Failed to load rider salary statements');
  }
  return {
    items: res.data.data,
    pagination: res.data.meta?.pagination,
  };
}

export async function generateRiderStatement(payload: {
  riderId: number;
  year: number;
  month: number;
  bonusAmount?: number;
  deductionsAmount?: number;
  submitForApproval?: boolean;
  notes?: string;
}): Promise<RiderMonthlyStatementRecord> {
  return unwrapApiResponse(
    apiClient.post<ApiResponse<RiderMonthlyStatementRecord>>(
      '/admin/riders/salary/statements/generate',
      payload
    )
  );
}

export async function approveRiderStatement(
  statementId: number,
  notes?: string
): Promise<RiderMonthlyStatementRecord> {
  return unwrapApiResponse(
    apiClient.post<ApiResponse<RiderMonthlyStatementRecord>>(
      `/admin/riders/salary/statements/${statementId}/approve`,
      notes ? { notes } : {}
    )
  );
}

export async function markRiderStatementPaid(
  statementId: number,
  payload: { paymentReference: string; notes?: string }
): Promise<RiderMonthlyStatementRecord> {
  return unwrapApiResponse(
    apiClient.post<ApiResponse<RiderMonthlyStatementRecord>>(
      `/admin/riders/salary/statements/${statementId}/mark-paid`,
      payload
    )
  );
}
