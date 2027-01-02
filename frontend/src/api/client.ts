import {
  AccountStatus,
  BulkStatusResult,
  CreatedUserResult,
  CreateProjectPayload,
  CreateUserPayload,
  EuEnvelope,
  EuEnvelopePayload,
  EuM1DocumentDto,
  EuM1TreeResponse,
  GroupMemberProfile,
  GroupPayload,
  JpM1DocumentDto,
  JpM1TreeResponse,
  M1DocumentDto,
  M1DocumentVersionDto,
  M1FormSubmissionDto,
  M1TreeResponse,
  MyGroupSummary,
  PagedLogsResponse,
  ProjectConfigOptions,
  ProjectDeletionRequest,
  ProjectSummaryDto,
  RegionalPackageDto,
  StudentBatchSummary,
  SubmissionDetail,
  SubmissionSummary,
  UserAccount,
  UserGroup,
} from '../types/auth';

const TOKEN_KEY = 'ectd_auth_token';
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

function apiUrl(path: string): string {
  return `${API_BASE_URL}${path}`;
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(apiUrl(path), { ...options, headers });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message || `Request failed (${res.status})`);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return res.json();
}

export const api = {
  login: (identifier: string, password: string) =>
    request<{ token: string; user: UserAccount }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    }),

  logout: () =>
    request<{ message: string }>('/api/auth/logout', {
      method: 'POST',
    }),

  me: () => request<UserAccount>('/api/auth/me'),

  changePassword: async (currentPassword: string, newPassword: string) => {
    const res = await request<{ message: string; token?: string; user: UserAccount }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    if (res.token) setStoredToken(res.token);
    return res;
  },

  getUserProfile: () => request<UserAccount>('/api/user/profile'),

  updateUserProfile: (email: string, contactNumber: string) =>
    request<UserAccount>('/api/user/profile', {
      method: 'PUT',
      body: JSON.stringify({ email, contactNumber }),
    }),

  changeUserPassword: async (currentPassword: string, newPassword: string) => {
    const res = await request<{ message: string; token?: string; user: UserAccount }>('/api/user/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    if (res.token) setStoredToken(res.token);
    return res;
  },

  getMyGroups: () => request<MyGroupSummary[]>('/api/user/groups'),

  getMyGroupMembers: (type: 'BATCH' | 'CUSTOM', groupId: string, search?: string, department?: string) => {
    const params = new URLSearchParams();
    if (search && search.trim()) params.set('search', search.trim());
    if (department && department.trim()) params.set('department', department.trim());
    const qs = params.toString();
    return request<GroupMemberProfile[]>(`/api/user/groups/${type}/${groupId}/members${qs ? `?${qs}` : ''}`);
  },

  getMySubmissions: () => request<SubmissionSummary[]>('/api/user/submissions/my'),

  getGroupSubmissions: () => request<SubmissionSummary[]>('/api/user/submissions/group'),

  getSubmissionDetails: (id: string) => request<SubmissionDetail>(`/api/user/submissions/${id}`),

  getMyLogs: (filters: { page?: number; size?: number; from?: string; to?: string; actionType?: string; module?: string }) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== undefined && v !== '') params.set(k, String(v));
    });
    return request<PagedLogsResponse>(`/api/user/logs/my?${params.toString()}`);
  },

  getGroupLogs: (filters: { page?: number; size?: number; groupId?: string; userId?: string; from?: string; to?: string; actionType?: string; module?: string }) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== undefined && v !== '') params.set(k, String(v));
    });
    return request<PagedLogsResponse>(`/api/user/logs/group?${params.toString()}`);
  },

  getProjectConfigOptions: () => request<ProjectConfigOptions>('/api/user/project-config/options'),

  createProject: (payload: CreateProjectPayload) =>
    request<ProjectSummaryDto>('/api/user/projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMyProjects: () => request<ProjectSummaryDto[]>('/api/user/projects/my'),

  getSharedProjects: () => request<ProjectSummaryDto[]>('/api/user/projects/shared'),

  createOrGetDemoProject: () =>
    request<ProjectSummaryDto>('/api/user/projects/demo', {
      method: 'POST',
    }),

  resetDemoProject: (projectId: string) =>
    request<{ message: string }>(`/api/user/projects/${projectId}/reset-demo`, {
      method: 'POST',
    }),

  requestProjectDeletion: (projectId: string, reason?: string) =>
    request<ProjectDeletionRequest>(`/api/user/projects/${projectId}/delete-request`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),

  getMyProjectDeletionRequests: () =>
    request<ProjectDeletionRequest[]>('/api/user/projects/delete-requests/my'),

  getUsaM1Tree: (projectId: string) =>
    request<M1TreeResponse>(`/api/user/projects/${projectId}/m1-usa/tree`),

  uploadUsaM1Files: async (projectId: string, elementId: string, files: File[], remark: string): Promise<M1DocumentDto[]> => {
    const token = getStoredToken();
    const formData = new FormData();
    formData.append('remark', remark);
    files.forEach((f) => formData.append('files', f));
    const res = await fetch(apiUrl(`/api/user/projects/${projectId}/m1-usa/elements/${encodeURIComponent(elementId)}/upload`), {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: formData,
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.message || `Upload failed (${res.status})`);
    }
    return res.json();
  },

  replaceUsaM1Document: async (projectId: string, documentId: string, file: File, remark: string): Promise<M1DocumentDto> => {
    const token = getStoredToken();
    const formData = new FormData();
    formData.append('remark', remark);
    formData.append('file', file);
    const res = await fetch(apiUrl(`/api/user/projects/${projectId}/m1-usa/documents/${documentId}/replace`), {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: formData,
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.message || `Replace failed (${res.status})`);
    }
    return res.json();
  },

  updateUsaM1DocumentStatus: (projectId: string, documentId: string, status: string, remark: string) =>
    request<M1DocumentDto>(`/api/user/projects/${projectId}/m1-usa/documents/${documentId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, remark }),
    }),

  downloadUsaM1Document: async (projectId: string, documentId: string, filename: string, inline = false): Promise<void> => {
    const token = getStoredToken();
    const res = await fetch(apiUrl(`/api/user/projects/${projectId}/m1-usa/documents/${documentId}/download?inline=${inline}`), {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (!res.ok) {
      throw new Error('Failed to retrieve document');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    if (inline) {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    }
  },

  fetchUsaM1DocumentBlob: async (projectId: string, documentId: string, inline = true): Promise<Blob> => {
    const token = getStoredToken();
    const res = await fetch(apiUrl(`/api/user/projects/${projectId}/m1-usa/documents/${documentId}/download?inline=${inline}`), {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (!res.ok) {
      throw new Error('Failed to retrieve document');
    }
    return res.blob();
  },

  deleteUsaM1Document: (projectId: string, documentId: string, remark: string) =>
    request<void>(`/api/user/projects/${projectId}/m1-usa/documents/${documentId}?remark=${encodeURIComponent(remark)}`, {
      method: 'DELETE',
    }),

  getUsaM1DocumentVersions: (projectId: string, documentId: string) =>
    request<M1DocumentDto[]>(`/api/user/projects/${projectId}/m1-usa/documents/${documentId}/versions`),

  submitUsaM1Form: (projectId: string, formType: string, formDataJson: string) =>
    request<M1FormSubmissionDto>(`/api/user/projects/${projectId}/m1-usa/forms`, {
      method: 'POST',
      body: JSON.stringify({ formType, formDataJson }),
    }),

  getEuM1Tree: (projectId: string) =>
    request<EuM1TreeResponse>(`/api/user/projects/${projectId}/m1-eu/tree`),

  saveEuEnvelope: (projectId: string, payload: EuEnvelopePayload) =>
    request<EuEnvelope>(`/api/user/projects/${projectId}/m1-eu/envelopes`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteEuEnvelope: (projectId: string, envelopeId: string) =>
    request<void>(`/api/user/projects/${projectId}/m1-eu/envelopes/${envelopeId}`, {
      method: 'DELETE',
    }),

  uploadEuM1Files: async (
    projectId: string,
    elementKey: string,
    files: File[],
    meta: { countryCode?: string; languageCode?: string; pidocType?: string; leafTitle?: string; sequenceNumber?: string; remark: string }
  ): Promise<EuM1DocumentDto[]> => {
    const token = getStoredToken();
    const formData = new FormData();
    formData.append('remark', meta.remark);
    files.forEach((f) => formData.append('files', f));
    if (meta.countryCode) formData.append('countryCode', meta.countryCode);
    if (meta.languageCode) formData.append('languageCode', meta.languageCode);
    if (meta.pidocType) formData.append('pidocType', meta.pidocType);
    if (meta.leafTitle) formData.append('leafTitle', meta.leafTitle);
    if (meta.sequenceNumber) formData.append('sequenceNumber', meta.sequenceNumber);
    const res = await fetch(apiUrl(`/api/user/projects/${projectId}/m1-eu/elements/${encodeURIComponent(elementKey)}/upload`), {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: formData,
    });
    if (!res.ok) {
      let msg = `Upload failed (${res.status})`;
      try {
        const body = (await res.json()) as { message?: string };
        if (body.message) msg = body.message;
      } catch {
        // ignore
      }
      throw new Error(msg);
    }
    return (await res.json()) as EuM1DocumentDto[];
  },

  replaceEuM1Document: async (projectId: string, documentId: string, file: File, remark: string): Promise<EuM1DocumentDto> => {
    const token = getStoredToken();
    const formData = new FormData();
    formData.append('remark', remark);
    formData.append('file', file);
    const res = await fetch(apiUrl(`/api/user/projects/${projectId}/m1-eu/documents/${documentId}/replace`), {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: formData,
    });
    if (!res.ok) {
      let msg = `Replace failed (${res.status})`;
      try {
        const body = (await res.json()) as { message?: string };
        if (body.message) msg = body.message;
      } catch {
        // ignore
      }
      throw new Error(msg);
    }
    return (await res.json()) as EuM1DocumentDto;
  },

  updateEuM1DocumentStatus: (projectId: string, documentId: string, status: string, remark: string) =>
    request<EuM1DocumentDto>(`/api/user/projects/${projectId}/m1-eu/documents/${documentId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, remark }),
    }),

  downloadEuM1DocumentBlob: async (projectId: string, documentId: string, inline: boolean): Promise<Blob> => {
    const token = getStoredToken();
    const res = await fetch(apiUrl(`/api/user/projects/${projectId}/m1-eu/documents/${documentId}/download?inline=${inline}`), {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch document (${res.status})`);
    }
    return res.blob();
  },

  getEuM1DocumentVersions: (projectId: string, documentId: string) =>
    request<EuM1DocumentDto[]>(`/api/user/projects/${projectId}/m1-eu/documents/${documentId}/versions`),

  deleteEuM1Document: (projectId: string, documentId: string, remark: string) =>
    request<void>(`/api/user/projects/${projectId}/m1-eu/documents/${documentId}?remark=${encodeURIComponent(remark)}`, {
      method: 'DELETE',
    }),

  downloadEuBackboneXml: async (projectId: string): Promise<Blob> => {
    const token = getStoredToken();
    const res = await fetch(apiUrl(`/api/user/projects/${projectId}/m1-eu/backbone-xml`), {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (!res.ok) {
      throw new Error(`Failed to generate eu-regional.xml (${res.status})`);
    }
    return res.blob();
  },

  getJpM1Tree: (projectId: string) =>
    request<JpM1TreeResponse>(`/api/user/projects/${projectId}/m1-jp/tree`),

  uploadJpM1Files: async (projectId: string, elementId: string, files: File[], remark: string): Promise<JpM1DocumentDto[]> => {
    const token = getStoredToken();
    const formData = new FormData();
    formData.append('remark', remark);
    files.forEach((f) => formData.append('files', f));
    const res = await fetch(apiUrl(`/api/user/projects/${projectId}/m1-jp/elements/${encodeURIComponent(elementId)}/upload`), {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: formData,
    });
    if (!res.ok) {
      let msg = `Upload failed (${res.status})`;
      try {
        const body = (await res.json()) as { message?: string };
        if (body.message) msg = body.message;
      } catch {
        // ignore
      }
      throw new Error(msg);
    }
    return (await res.json()) as JpM1DocumentDto[];
  },

  replaceJpM1Document: async (projectId: string, documentId: string, file: File, remark: string): Promise<JpM1DocumentDto> => {
    const token = getStoredToken();
    const formData = new FormData();
    formData.append('remark', remark);
    formData.append('file', file);
    const res = await fetch(apiUrl(`/api/user/projects/${projectId}/m1-jp/documents/${documentId}/replace`), {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: formData,
    });
    if (!res.ok) {
      let msg = `Replace failed (${res.status})`;
      try {
        const body = (await res.json()) as { message?: string };
        if (body.message) msg = body.message;
      } catch {
        // ignore
      }
      throw new Error(msg);
    }
    return (await res.json()) as JpM1DocumentDto;
  },

  updateJpM1DocumentStatus: (projectId: string, documentId: string, status: string, remark: string) =>
    request<JpM1DocumentDto>(`/api/user/projects/${projectId}/m1-jp/documents/${documentId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, remark }),
    }),

  downloadJpM1DocumentBlob: async (projectId: string, documentId: string, inline: boolean): Promise<Blob> => {
    const token = getStoredToken();
    const res = await fetch(apiUrl(`/api/user/projects/${projectId}/m1-jp/documents/${documentId}/download?inline=${inline}`), {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch document (${res.status})`);
    }
    return res.blob();
  },

  getJpM1DocumentVersions: (projectId: string, documentId: string) =>
    request<JpM1DocumentDto[]>(`/api/user/projects/${projectId}/m1-jp/documents/${documentId}/versions`),

  deleteJpM1Document: (projectId: string, documentId: string, remark: string) =>
    request<void>(`/api/user/projects/${projectId}/m1-jp/documents/${documentId}?remark=${encodeURIComponent(remark)}`, {
      method: 'DELETE',
    }),

  listUsers: () => request<UserAccount[]>('/api/admin/users'),

  getUser: (id: string) => request<UserAccount>(`/api/admin/users/${id}`),

  createUser: (payload: CreateUserPayload) =>
    request<CreatedUserResult>('/api/admin/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateUser: (id: string, payload: CreateUserPayload) =>
    request<UserAccount>(`/api/admin/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  updateUserStatus: (id: string, status: AccountStatus, reason?: string) =>
    request<UserAccount>(`/api/admin/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, reason }),
    }),

  listBatches: () => request<StudentBatchSummary[]>('/api/admin/batches'),

  listBatchStudents: (passoutYear: number, search?: string) =>
    request<UserAccount[]>(
      search && search.trim()
        ? `/api/admin/batches/${passoutYear}/students?search=${encodeURIComponent(search.trim())}`
        : `/api/admin/batches/${passoutYear}/students`
    ),

  bulkUpdateBatchStatus: (passoutYear: number, status: AccountStatus, reason?: string) =>
    request<BulkStatusResult>(`/api/admin/batches/${passoutYear}/status`, {
      method: 'POST',
      body: JSON.stringify({ status, reason }),
    }),

  resetUserPassword: (id: string) =>
    request<{ temporaryPassword: string }>(`/api/admin/users/${id}/reset-password`, {
      method: 'POST',
    }),

  deleteUser: (id: string) =>
    request<void>(`/api/admin/users/${id}`, {
      method: 'DELETE',
    }),

  listGroups: () => request<UserGroup[]>('/api/admin/groups'),

  listAvailableUsers: (excludeGroupId?: string) =>
    request<UserAccount[]>(
      excludeGroupId
        ? `/api/admin/groups/available-users?excludeGroupId=${encodeURIComponent(excludeGroupId)}`
        : '/api/admin/groups/available-users'
    ),

  createGroup: (payload: GroupPayload) =>
    request<UserGroup>('/api/admin/groups', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateGroup: (id: string, payload: GroupPayload) =>
    request<UserGroup>(`/api/admin/groups/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteGroup: (id: string) =>
    request<void>(`/api/admin/groups/${id}`, {
      method: 'DELETE',
    }),

  listProjectDeletionRequests: (status?: string) =>
    request<ProjectDeletionRequest[]>(
      status && status !== 'ALL'
        ? `/api/admin/project-deletions?status=${encodeURIComponent(status)}`
        : '/api/admin/project-deletions'
    ),

  approveProjectDeletion: (requestId: string, reviewNote?: string) =>
    request<ProjectDeletionRequest>(`/api/admin/project-deletions/${requestId}/approve`, {
      method: 'POST',
      body: JSON.stringify({ reviewNote }),
    }),

  rejectProjectDeletion: (requestId: string, reviewNote?: string) =>
    request<ProjectDeletionRequest>(`/api/admin/project-deletions/${requestId}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reviewNote }),
    }),
};
