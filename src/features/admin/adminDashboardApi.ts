import { apiClient, unwrapApiResponse } from '@/lib/apiClient';
import type { ApiResponse } from '@/types/api';

interface BackendDashboardStatsResponse {
  totalUsers: number;
  totalCustomers: number;
  totalPharmacies: number;
  approvedPharmacies: number;
  pendingPharmacies: number;
  suspendedPharmacies: number;
  totalRiders: number;
  approvedRiders: number;
  pendingRiders: number;
  totalMedicines: number;
  approvedMedicines: number;
  pendingMedicines: number;
  lowStockMedicines: number;
  totalPrescriptions: number;
  pendingPrescriptions: number;
  totalOrders: number;
  placedOrders: number;
  activeOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  totalPaidOrderRevenue: number;
  totalPlatformCommission: number;
  activeDeliveries: number;
  completedDeliveries: number;
  failedDeliveries: number;
  capturedPaymentsCount: number;
  totalCapturedPaymentAmount: number;
  pendingRefundsCount: number;
  processedRefundsCount: number;
  pendingPayoutsCount: number;
  approvedPayoutsCount: number;
  pendingPayoutsAmount: number;
  paidPayoutsAmount: number;
  pendingRiderStatementsCount: number;
  approvedRiderStatementsCount: number;
}

export interface DashboardStats {
  totalCustomers: number;
  activePharmacies: number;
  pendingPharmacyApprovals: number;
  totalMedicines: number;
  pendingMedicineApprovals: number;
  pendingPrescriptions: number;
  totalOrders: number;
  activeDeliveries: number;
  completedDeliveries: number;
  totalPayments: number;
  processedRefundsCount: number;
  pendingRefundsCount: number;
  pendingPayouts: number;
  paidPayoutsAmount: number;
  totalPlatformCommission: number;
  pendingRiderStatementsCount: number;
}

export async function fetchDashboardStats(): Promise<DashboardStats> {
  const raw = await unwrapApiResponse(
    apiClient.get<ApiResponse<BackendDashboardStatsResponse>>('/admin/dashboard/stats')
  );
  return {
    totalCustomers: raw.totalCustomers ?? 0,
    activePharmacies: raw.approvedPharmacies ?? 0,
    pendingPharmacyApprovals: raw.pendingPharmacies ?? 0,
    totalMedicines: raw.totalMedicines ?? 0,
    pendingMedicineApprovals: raw.pendingMedicines ?? 0,
    pendingPrescriptions: raw.pendingPrescriptions ?? 0,
    totalOrders: raw.totalOrders ?? 0,
    activeDeliveries: raw.activeDeliveries ?? 0,
    completedDeliveries: raw.completedDeliveries ?? 0,
    totalPayments: Number(raw.totalCapturedPaymentAmount ?? 0),
    processedRefundsCount: raw.processedRefundsCount ?? 0,
    pendingRefundsCount: raw.pendingRefundsCount ?? 0,
    pendingPayouts: Number(raw.pendingPayoutsAmount ?? 0),
    paidPayoutsAmount: Number(raw.paidPayoutsAmount ?? 0),
    totalPlatformCommission: Number(raw.totalPlatformCommission ?? 0),
    pendingRiderStatementsCount: raw.pendingRiderStatementsCount ?? 0,
  };
}
