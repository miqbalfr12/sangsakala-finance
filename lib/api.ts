const API_BASE =
  process.env.NEXT_PUBLIC_FINANCE_API_URL ||
  (typeof window !== "undefined" && window.location.hostname === "localhost"
    ? "http://localhost:4000/api/finance"
    : "https://api.sangsakala.com/api/finance");

export interface FinUser {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  activeRole: string; // approver | treasurer | applicant | auditor | org_admin
  isPlatformAdmin?: boolean;
  organization: {
    id: string;
    code: string;
    name: string;
    legalName?: string | null;
  } | null;
  activeEventId?: string | null;
  allRoles: Array<{
    role: string;
    organizationId: string;
    eventId?: string | null;
  }>;
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("fin_token");
}

export function setToken(token: string) {
  if (typeof window !== "undefined") {
    localStorage.setItem("fin_token", token);
  }
}

export function removeToken() {
  if (typeof window !== "undefined") {
    localStorage.removeItem("fin_token");
    localStorage.removeItem("fin_user");
  }
}

export function getStoredUser(): FinUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem("fin_user");
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setStoredUser(user: FinUser) {
  if (typeof window !== "undefined") {
    localStorage.setItem("fin_user", JSON.stringify(user));
  }
}

async function request<T = any>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const json = await res.json().catch(() => ({}));

  if (!res.ok) {
    if (res.status === 401 && typeof window !== "undefined") {
      removeToken();
      if (!window.location.pathname.includes("/login")) {
        window.location.href = "/login";
      }
    }
    throw new Error(json.message || `Request failed with status ${res.status}`);
  }

  return json;
}

export const finApi = {
  // Auth
  login: async (email: string, password: string) => {
    const res = await request<{ success: boolean; token: string; user: FinUser }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setToken(res.token);
    setStoredUser(res.user);
    return res;
  },

  getMe: async () => {
    const res = await request<{ success: boolean; user: FinUser }>("/auth/me");
    setStoredUser(res.user);
    return res.user;
  },

  switchContext: async (role?: string, organizationId?: string, eventId?: string | null) => {
    const res = await request<{
      success: boolean;
      token: string;
      activeRole: string;
      organization?: any;
      activeEventId: string | null;
    }>("/auth/switch-context", {
      method: "POST",
      body: JSON.stringify({ role, organizationId, eventId }),
    });
    if (res.token) {
      setToken(res.token);
      const cur = getStoredUser();
      if (cur) {
        if (role) cur.activeRole = res.activeRole;
        if (res.organization) cur.organization = res.organization;
        setStoredUser(cur);
      }
    }
    return res;
  },

  logout: () => {
    removeToken();
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
  },

  // Reports / Dashboard
  getSummary: async (eventId?: string) => {
    const query = eventId ? `?eventId=${eventId}` : "";
    return request<{ success: boolean; data: any }>(`/reports/summary${query}`);
  },

  // Accounts
  getAccounts: async () => {
    return request<{ success: boolean; data: any[] }>("/organizations/accounts");
  },

  createAccount: async (data: any) => {
    return request<{ success: boolean; data: any }>("/organizations/accounts", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  updateAccount: async (accountId: string, data: any) => {
    return request<{ success: boolean; message: string; data: any }>(`/organizations/accounts/${accountId}`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  getCurrentOrganization: async () => {
    return request<{ success: boolean; data: any }>("/organizations/current");
  },

  updateOrganization: async (data: any) => {
    return request<{ success: boolean; message: string; data: any }>("/organizations/current", {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  // Multi-Organization Management
  getAllOrganizations: async () => {
    return request<{ success: boolean; data: any[] }>("/organizations/all");
  },

  getMyOrganizations: async () => {
    return request<{ success: boolean; data: any[] }>("/organizations/my");
  },

  createOrganization: async (data: {
    code: string;
    name: string;
    legalName?: string;
    address?: string;
    contactPerson?: string;
    phone?: string;
    email?: string;
  }) => {
    return request<{ success: boolean; message: string; data: any }>("/organizations", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  assignEventToOrganization: async (orgId: string, eventId: string, role: string = "host") => {
    return request<{ success: boolean; message: string }>(`/organizations/${orgId}/events`, {
      method: "POST",
      body: JSON.stringify({ eventId, role }),
    });
  },

  unassignEventFromOrganization: async (orgId: string, eventId: string) => {
    return request<{ success: boolean; message: string }>(`/organizations/${orgId}/events/${eventId}`, {
      method: "DELETE",
    });
  },

  // Bank Reconciliations
  getReconciliations: async () => {
    return request<{ success: boolean; data: any[] }>("/reconciliations");
  },

  createReconciliation: async (data: { accountId: string; statementDate: string; statementBalance: number; notes?: string }) => {
    return request<{ success: boolean; message: string; data: any }>("/reconciliations", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  // Events & Users Management (org_admin)
  getEvents: async () => {
    return request<{ success: boolean; data: Array<{ id: string; name: string; slug: string; status: string }> }>("/organizations/events");
  },

  getUsers: async () => {
    return request<{ success: boolean; data: any[] }>("/organizations/users");
  },

  createUser: async (data: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    roles: string[];
    eventId?: string | null;
  }) => {
    return request<{ success: boolean; message: string; data: any }>("/organizations/users", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  resetUserPassword: async (userId: string, newPassword: string) => {
    return request<{ success: boolean; message: string }>(`/organizations/users/${userId}/reset-password`, {
      method: "POST",
      body: JSON.stringify({ newPassword }),
    });
  },

  toggleUserStatus: async (userId: string, status: "active" | "inactive") => {
    return request<{ success: boolean; message: string }>(`/organizations/users/${userId}/status`, {
      method: "POST",
      body: JSON.stringify({ status }),
    });
  },

  updateUserRoles: async (userId: string, roles: string[], eventId?: string | null) => {
    return request<{ success: boolean; message: string; data: any }>(`/organizations/users/${userId}/roles`, {
      method: "POST",
      body: JSON.stringify({ roles, eventId }),
    });
  },

  // Budgets
  getBudgets: async (eventId?: string) => {
    const query = eventId ? `?eventId=${eventId}` : "";
    return request<{ success: boolean; data: any[] }>(`/budgets${query}`);
  },

  createBudget: async (data: any) => {
    return request<{ success: boolean; data: any }>("/budgets", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  // Expenses
  getExpenses: async (status?: string, eventId?: string) => {
    const params = new URLSearchParams();
    if (status) params.append("status", status);
    if (eventId) params.append("eventId", eventId);
    const qs = params.toString() ? `?${params.toString()}` : "";
    return request<{ success: boolean; data: any[] }>(`/expenses${qs}`);
  },

  createExpense: async (data: any) => {
    return request<{ success: boolean; data: any; isOverBudgetWarning?: boolean }>("/expenses", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  decideExpense: async (id: string, decision: "APPROVE" | "REJECT" | "REQUEST_REVISION", approvedAmount?: number, reason?: string) => {
    return request<{ success: boolean; message: string; status: string }>(`/expenses/${id}/decision`, {
      method: "POST",
      body: JSON.stringify({ decision, approvedAmount, reason }),
    });
  },

  payExpense: async (id: string, data: { accountId: string; paymentReference: string; proofFileUrl: string; paidAmount: number; notes?: string }) => {
    return request<{ success: boolean; message: string; status: string; journalNumber: string }>(`/expenses/${id}/pay`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  // Fees
  getFees: async (eventId?: string) => {
    const query = eventId ? `?eventId=${eventId}` : "";
    return request<{ success: boolean; data: any[] }>(`/fees${query}`);
  },

  createFee: async (data: any) => {
    return request<{ success: boolean; data: any }>("/fees", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  // Income
  getIncome: async (sourceType?: string, eventId?: string) => {
    const params = new URLSearchParams();
    if (sourceType) params.append("sourceType", sourceType);
    if (eventId) params.append("eventId", eventId);
    const qs = params.toString() ? `?${params.toString()}` : "";
    return request<{ success: boolean; data: any[] }>(`/income${qs}`);
  },

  createManualIncome: async (data: any) => {
    return request<{ success: boolean; data: any }>("/income/manual", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  syncRegistrations: async (eventId?: string) => {
    return request<{
      success: boolean;
      message: string;
      data: {
        syncedCount: number;
        totalSyncedAmount: number;
        alreadySyncedCount: number;
        accountName: string;
      };
    }>("/income/sync-registrations", {
      method: "POST",
      body: JSON.stringify({ eventId }),
    });
  },

  // Journals
  getJournals: async (eventId?: string) => {
    const query = eventId ? `?eventId=${eventId}` : "";
    return request<{ success: boolean; data: any[] }>(`/journals${query}`);
  },

  reverseJournal: async (id: string, reason: string) => {
    return request<{ success: boolean; message: string; data: any }>(`/journals/${id}/reverse`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    });
  },
};
