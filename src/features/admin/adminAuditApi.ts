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

export async function listAuditLogs(params?: AuditLogFilterParams): Promise<PagedAuditLogs> {
  const res = await apiClient.get<ApiResponse<AuditLogEntry[]>>('/admin/audit-logs', { params });
  if (!res.data.success || !res.data.data) {
    throw new Error(res.data.error?.message || res.data.message || 'Failed to fetch audit logs');
  }
  return {
    items: res.data.data,
    pagination: res.data.meta?.pagination,
  };
}
