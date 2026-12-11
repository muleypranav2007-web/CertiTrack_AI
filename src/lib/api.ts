import type {
  AuthUser,
  CertificateRecord,
  DashboardData,
  DuplicateMatch,
  PlatformSummary,
  RankingsData,
  StagedExtractionItem,
} from '../types';

let memoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody && typeof errBody.error === 'string') {
        message = errBody.error;
      }
    } catch {
      // Ignore JSON parse failure
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

export const authApi = {
  async restoreSession(): Promise<{ authenticated: boolean; token?: string; user?: AuthUser }> {
    const res = await apiFetch<{ authenticated: boolean; token?: string; user?: AuthUser }>('/api/auth/session');
    if (res.authenticated && res.token) {
      setAuthToken(res.token);
    }
    return res;
  },

  async login(email: string, password: string, remember_me: boolean): Promise<{ token: string; user: AuthUser }> {
    const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, remember_me }),
    });
    setAuthToken(res.token);
    return res;
  },

  async register(
    full_name: string,
    email: string,
    password: string,
    confirm_password: string
  ): Promise<{ token: string; user: AuthUser }> {
    const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ full_name, email, password, confirm_password }),
    });
    setAuthToken(res.token);
    return res;
  },

  async logout(): Promise<void> {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    setAuthToken(null);
  },

  async forgotPassword(email: string): Promise<{ message: string }> {
    return apiFetch('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  async changePassword(
    current_password: string,
    new_password: string,
    confirm_password: string
  ): Promise<{ message: string }> {
    return apiFetch('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ current_password, new_password, confirm_password }),
    });
  },
};

export const certificatesApi = {
  async extractFiles(files: File[]): Promise<{ items: StagedExtractionItem[] }> {
    const formData = new FormData();
    for (const file of files) {
      formData.append('files', file);
    }
    return apiFetch('/api/certificates/extract', {
      method: 'POST',
      body: formData,
    });
  },

  async checkDuplicates(payload: {
    certificate_name: string;
    platform_name: string;
    earning_date: string;
    skills: string;
    raw_text: string;
    exclude_certificate_id?: number;
  }): Promise<{ duplicates: DuplicateMatch[] }> {
    return apiFetch('/api/certificates/check-duplicates', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async confirmCertificates(
    items: Array<{
      stored_file_name: string;
      original_file_name: string;
      file_mime: string;
      platform_name: string;
      certificate_name: string;
      badge_name: string;
      earning_date: string;
      certificate_type: string;
      difficulty_level: string;
      skills: string;
      confidence_score: number;
      difficulty_reason: string;
      raw_text: string;
    }>
  ): Promise<{ saved_count: number; certificates: CertificateRecord[] }> {
    return apiFetch('/api/certificates/confirm', {
      method: 'POST',
      body: JSON.stringify({ items }),
    });
  },

  async list(params?: {
    search?: string;
    platform?: string;
    certificate_type?: string;
    difficulty_level?: string;
    sort_by?: string;
  }): Promise<{ certificates: CertificateRecord[] }> {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.platform && params.platform !== 'All') qs.set('platform', params.platform);
    if (params?.certificate_type && params.certificate_type !== 'All') {
      qs.set('certificate_type', params.certificate_type);
    }
    if (params?.difficulty_level && params.difficulty_level !== 'All') {
      qs.set('difficulty_level', params.difficulty_level);
    }
    if (params?.sort_by) qs.set('sort_by', params.sort_by);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiFetch(`/api/certificates${suffix}`);
  },

  async getById(id: number): Promise<{ certificate: CertificateRecord; duplicates: DuplicateMatch[] }> {
    return apiFetch(`/api/certificates/${id}`);
  },

  async update(
    id: number,
    payload: Partial<{
      platform_name: string;
      certificate_name: string;
      badge_name: string;
      earning_date: string;
      certificate_type: string;
      difficulty_level: string;
      skills: string;
      difficulty_reason: string;
    }>
  ): Promise<{ certificate: CertificateRecord }> {
    return apiFetch(`/api/certificates/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async remove(id: number): Promise<{ deleted: boolean }> {
    return apiFetch(`/api/certificates/${id}`, { method: 'DELETE' });
  },

  async loadSample(): Promise<{ added: number; message: string }> {
    return apiFetch('/api/certificates/load-sample', { method: 'POST' });
  },

  async clearSamples(): Promise<{ removed: number }> {
    return apiFetch('/api/certificates/clear-samples', { method: 'DELETE' });
  },

  async fetchFileBlobUrl(id: number): Promise<{ url: string; mime: string }> {
    const headers = new Headers();
    if (memoryToken) {
      headers.set('Authorization', `Bearer ${memoryToken}`);
    }
    const res = await fetch(`/api/certificates/${id}/file`, { headers, credentials: 'include' });
    if (!res.ok) {
      throw new Error('Preview file unavailable');
    }
    const blob = await res.blob();
    return { url: URL.createObjectURL(blob), mime: blob.type };
  },
};

export const platformsApi = {
  async list(): Promise<{ platforms: PlatformSummary[] }> {
    return apiFetch('/api/platforms');
  },

  async getById(
    id: number
  ): Promise<{ platform: { platform_id: number; platform_name: string }; certificates: CertificateRecord[] }> {
    return apiFetch(`/api/platforms/${id}`);
  },
};

export const analyticsApi = {
  async getDashboard(): Promise<DashboardData> {
    return apiFetch('/api/analytics/dashboard');
  },

  async getRankings(): Promise<RankingsData> {
    return apiFetch('/api/analytics/rankings');
  },
};

export async function downloadExportFile(
  format: 'excel' | 'csv',
  reportType: string,
  filterValue = ''
): Promise<void> {
  const qs = new URLSearchParams({ report_type: reportType });
  if (filterValue) qs.set('filter_value', filterValue);

  const headers = new Headers();
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }

  const res = await fetch(`/api/exports/${format}?${qs.toString()}`, {
    headers,
    credentials: 'include',
  });

  if (!res.ok) {
    throw new Error('Failed to export report.');
  }

  const disposition = res.headers.get('Content-Disposition') ?? '';
  const match = disposition.match(/filename="([^"]+)"/);
  const fallbackName = format === 'excel' ? 'certitrack_report.xlsx' : 'certitrack_report.csv';
  const fileName = match?.[1] ?? fallbackName;

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
