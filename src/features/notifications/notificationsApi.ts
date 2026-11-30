import { apiClient, unwrapApiResponse } from '@/lib/apiClient';
import type { ApiResponse, PageMeta } from '@/types/api';

export interface UserNotification {
  id: number;
  type: string;
  notificationType?: string;
  title: string;
  message: string;
  referenceType?: string | null;
  referenceId?: string | number | null;
  actionUrl?: string | null;
  read: boolean;
  readAt?: string | null;
  createdAt: string;
}

export interface UnreadCountPayload {
  unreadCount: number;
}

export interface PagedNotifications {
  items: UserNotification[];
  pagination?: PageMeta;
}

function mapNotification(raw: UserNotification): UserNotification {
  return {
    ...raw,
    type: raw.type || raw.notificationType || 'GENERAL',
  };
}

export async function listNotifications(params?: {
  page?: number;
  size?: number;
}): Promise<PagedNotifications> {
  const res = await apiClient.get<ApiResponse<UserNotification[]>>('/notifications', { params });
  if (!res.data.success || !res.data.data) {
    throw new Error(res.data.error?.message || res.data.message || 'Failed to fetch notifications');
  }
  return {
    items: res.data.data.map(mapNotification),
    pagination: res.data.meta?.pagination,
  };
}

export async function getUnreadCount(): Promise<number> {
  const payload = await unwrapApiResponse(
    apiClient.get<ApiResponse<UnreadCountPayload | number>>('/notifications/unread-count')
  );
  return typeof payload === 'number' ? payload : payload.unreadCount;
}

export async function markAsRead(notificationId: number): Promise<UserNotification | null> {
  const res = await apiClient.put<ApiResponse<UserNotification | null>>(
    `/notifications/${notificationId}/read`
  );
  if (!res.data.success) {
    throw new Error(res.data.error?.message || res.data.message || 'Failed to mark notification as read');
  }
  return res.data.data ? mapNotification(res.data.data) : null;
}

export async function markAllRead(): Promise<void> {
  const res = await apiClient.put<ApiResponse<{ updatedCount?: number } | null>>('/notifications/read-all');
  if (!res.data.success) {
    throw new Error(res.data.error?.message || res.data.message || 'Failed to mark all notifications as read');
  }
}
