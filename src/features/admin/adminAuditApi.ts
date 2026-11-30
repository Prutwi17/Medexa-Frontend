import { apiClient } from '@/lib/apiClient';
import type { ApiResponse, PageMeta } from '@/types/api';

export interface AuditLogEntry {
  id: number;
  actorUserId?: number | null;
  actorName?: string | null;
  actorEmail?: string | null;
  actorRole?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  correlationId?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  details?: string | null;
  metadataJson?: string | Record<string, string | number | boolean | null> | null;
  createdAt: string;
}

export interface AuditLogFilterParams {
  action?: string;
  entityType?: string;
  from?: string;
  to?: string;
  page?: number;
  size?: number;
}

export interface PagedAuditLogs {
  items: AuditLogEntry[];
  pagination?: PageMeta;
}

function toIsoBoundary(dateStr?: string, endOfDay = false): string | undefined {
  if (!dateStr) return undefined;
  if (dateStr.includes('T')) return dateStr;
  return endOfDay ? `${dateStr}T23:59:59Z` : `${dateStr}T00:00:00Z`;
}

export async function listAuditLogs(params?: AuditLogFilterParams): Promise<PagedAuditLogs> {
  const queryParams = params
    ? {
        ...params,
        from: toIsoBoundary(params.from, false),
        to: toIsoBoundary(params.to, true),
      }
    : undefined;
  const res = await apiClient.get<ApiResponse<AuditLogEntry[]>>('/admin/audit-logs', { params: queryParams });
  if (!res.data.success || !res.data.data) {
    throw new Error(res.data.error?.message || res.data.message || 'Failed to fetch audit logs');
  }
  return {
    items: res.data.data,
    pagination: res.data.meta?.pagination,
  };
}
