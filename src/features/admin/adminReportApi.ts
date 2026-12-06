import { apiClient, unwrapApiResponse } from '@/lib/apiClient';
import type { ApiResponse } from '@/types/api';

export type ReportType =
  | 'ORDERS'
  | 'SALES'
  | 'INVENTORY'
  | 'EXPIRED_BATCHES'
  | 'PAYOUTS'
  | 'EARNINGS'
  | 'PAYMENTS'
  | 'DELIVERY_PERFORMANCE';

const REPORT_ENDPOINT_MAP: Record<ReportType, string> = {
  ORDERS: 'orders',
  SALES: 'sales',
  INVENTORY: 'inventory',
  EXPIRED_BATCHES: 'expired-batches',
  PAYOUTS: 'payouts',
  EARNINGS: 'earnings',
  PAYMENTS: 'payments',
  DELIVERY_PERFORMANCE: 'delivery-performance',
};

export type ReportCellValue = string | number | boolean | null | undefined;
export type ReportRow = Record<string, ReportCellValue>;

export interface ReportColumnMeta {
  key: string;
  label: string;
  type?: 'text' | 'currency' | 'number' | 'date' | 'status';
}

export interface ReportResponse {
  reportType: ReportType;
  fromDate?: string | null;
  toDate?: string | null;
  generatedAt?: string;
  columns?: ReportColumnMeta[];
  summary?: Record<string, ReportCellValue>;
  rows: ReportRow[];
}

export interface ReportFilterParams {
  from?: string;
  to?: string;
  page?: number;
  size?: number;
}

function toIsoBoundary(dateStr?: string, endOfDay = false): string | undefined {
  if (!dateStr) return undefined;
  if (dateStr.includes('T')) return dateStr;
  return endOfDay ? `${dateStr}T23:59:59Z` : `${dateStr}T00:00:00Z`;
}

export async function fetchReport(
  reportType: ReportType,
  params?: ReportFilterParams
): Promise<ReportResponse> {
  const endpoint = REPORT_ENDPOINT_MAP[reportType];
  const raw = await unwrapApiResponse(
    apiClient.get<ApiResponse<ReportRow[] | Record<string, unknown>>>(`/admin/reports/${endpoint}`, {
      params: {
        from: toIsoBoundary(params?.from, false),
        to: toIsoBoundary(params?.to, true),
        format: 'json',
      },
    })
  );

  if (Array.isArray(raw)) {
    return {
      reportType,
      fromDate: params?.from ?? null,
      toDate: params?.to ?? null,
      rows: raw,
    };
  }

  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    const arrayKey = Object.keys(obj).find((k) => Array.isArray(obj[k]));
    const rows = arrayKey && Array.isArray(obj[arrayKey]) ? (obj[arrayKey] as ReportRow[]) : [];
    const summary: Record<string, ReportCellValue> = {};
    for (const [k, v] of Object.entries(obj)) {
      if (k !== arrayKey && (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean' || v === null)) {
        summary[k] = v;
      }
    }
    return {
      reportType,
      fromDate: params?.from ?? null,
      toDate: params?.to ?? null,
      summary: Object.keys(summary).length > 0 ? summary : undefined,
      rows,
    };
  }

  return {
    reportType,
    fromDate: params?.from ?? null,
    toDate: params?.to ?? null,
    rows: [],
  };
}

export async function downloadReportCsv(
  reportType: ReportType,
  params?: { from?: string; to?: string }
): Promise<void> {
  const endpoint = REPORT_ENDPOINT_MAP[reportType];
  const response = await apiClient.get<Blob>(`/admin/reports/${endpoint}`, {
    params: {
      from: toIsoBoundary(params?.from, false),
      to: toIsoBoundary(params?.to, true),
      format: 'csv',
    },
    responseType: 'blob',
  });
  const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const suffix = params?.from && params?.to ? `-${params.from}-to-${params.to}` : '';
  link.download = `medexa-${endpoint}${suffix}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
