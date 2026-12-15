import { apiClient, unwrapApiResponse } from '@/lib/apiClient';
import type { ApiResponse, PageMeta } from '@/types/api';
import type { AccountStatus, AuthProviderType, UserRole } from '@/types/auth';

export interface AdminUserRecord {
  id: number;
  fullName: string;
  email: string;
  phoneNumber?: string | null;
  role: UserRole;
  accountStatus: AccountStatus;
  authProvider: AuthProviderType;
  emailVerified: boolean;
  lastLoginAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface AdminUserListParams {
  role?: UserRole;
  status?: AccountStatus;
  q?: string;
  page?: number;
  size?: number;
}

export interface PagedAdminUsers {
  items: AdminUserRecord[];
  pagination?: PageMeta;
}

export interface AdminUserUpdatePayload {
  fullName: string;
  email: string;
  phoneNumber?: string;
  emailVerified?: boolean;
  reason?: string;
}

export interface AdminUserStatusPayload {
  suspended: boolean;
  reason?: string;
}

export async function listAdminUsers(params?: AdminUserListParams): Promise<PagedAdminUsers> {
  const res = await apiClient.get<ApiResponse<AdminUserRecord[]>>('/admin/users', { params });
  if (!res.data.success || !res.data.data) {
    throw new Error(res.data.error?.message || res.data.message || 'Failed to load users');
  }
  return {
    items: res.data.data,
    pagination: res.data.meta?.pagination,
  };
}

export async function updateAdminUser(
  userId: number,
  payload: AdminUserUpdatePayload
): Promise<AdminUserRecord> {
  return unwrapApiResponse<AdminUserRecord>(
    apiClient.put<ApiResponse<AdminUserRecord>>(`/admin/users/${userId}`, payload)
  );
}

export async function updateAdminUserStatus(
  userId: number,
  payload: AdminUserStatusPayload
): Promise<AdminUserRecord> {
  return unwrapApiResponse<AdminUserRecord>(
    apiClient.patch<ApiResponse<AdminUserRecord>>(`/admin/users/${userId}/status`, payload)
  );
}
