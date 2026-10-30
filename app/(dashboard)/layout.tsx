"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  finApi,
  getStoredUser,
  getToken,
  FinUser,
} from "@/lib/api";
import { APP_VERSION } from "@/lib/version";
import { ROLE_DEFINITIONS } from "@/lib/roles";
import {
  LayoutDashboard,
  CheckCircle2,
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  PieChart,
  BookOpen,
  FileSpreadsheet,
  Users,
  LogOut,
  Building2,
  ShieldCheck,
  Landmark,
  Scale,
  Globe,
} from "lucide-react";
import { toast } from "sonner";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [user, setUser] = useState<FinUser | null>(null);
  const [organizations, setOrganizations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      window.location.href = "/login";
      return;
    }

    const stored = getStoredUser();
    if (stored) {
      setUser(stored);
      setLoading(false);
    }

    finApi
      .getMe()
      .then((u) => {
        setUser(u);
        setLoading(false);
        if (u.isPlatformAdmin) {
          finApi.getAllOrganizations().then((res) => {
            setOrganizations(res.data || []);
          }).catch(() => {});
        } else {
          finApi.getMyOrganizations().then((res) => {
            setOrganizations(res.data || []);
          }).catch(() => {});
        }
      })
      .catch(() => {
        window.location.href = "/login";
      });
  }, []);

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs uppercase tracking-widest font-semibold text-slate-500">
            Memuat Sistem Keuangan...
          </span>
        </div>
      </div>
    );
  }

  const role = user.activeRole;
  const isApprover = role === "approver" || role === "org_admin";
  const isTreasurer = role === "treasurer" || role === "org_admin";
  const isApplicant = role === "applicant" || role === "org_admin";
  const isAuditor = role === "auditor" || role === "org_admin";
  const isOrgAdmin = role === "org_admin";

  const operationalItems = [
    { label: "Ringkasan", href: "/", icon: LayoutDashboard, show: true },
    {
      label: "Persetujuan (Approver)",
      href: "/approval",
      icon: CheckCircle2,
      show: isApprover,
      highlight: true,
    },
    {
      label: "Siap Bayar (Ready to Pay)",
      href: "/ready-to-pay",
      icon: Wallet,
      show: isTreasurer,
      highlight: true,
    },
    {
      label: "Pengajuan Biaya",
      href: "/expenses",
      icon: ArrowUpRight,
      show: isApplicant || isTreasurer || isApprover,
    },
    {
      label: "Pemasukan & Registrasi",
      href: "/income",
      icon: ArrowDownLeft,
      show: isTreasurer || isAuditor,
    },
    {
      label: "Pagu Anggaran (Budgets)",
      href: "/budgets",
      icon: PieChart,
      show: isApprover || isTreasurer || isAuditor,
    },
    {
      label: "Buku Jurnal (Ledger)",
      href: "/journals",
      icon: BookOpen,
      show: isTreasurer || isApprover || isAuditor,
    },
    {
      label: "Laporan Keuangan",
      href: "/reports",
      icon: FileSpreadsheet,
      show: true,
    },
  ];

  const adminItems = [
    {
      label: "Kelola Seluruh Organisasi",
      href: "/organizations",
      icon: Globe,
      show: Boolean(user.isPlatformAdmin),
      highlight: true,
    },
    {
      label: "Rekening Kas & Bank",
      href: "/accounts",
      icon: Landmark,
      show: isTreasurer || isOrgAdmin,
    },
    {
      label: "Rekonsiliasi Bank",
      href: "/reconciliations",
      icon: Scale,
      show: isTreasurer || isOrgAdmin,
    },
    {
      label: "Manajemen Pengguna",
      href: "/users",
      icon: Users,
      show: isOrgAdmin,
    },
    {
      label: "Profil Organisasi",
      href: "/organization",
      icon: Building2,
      show: isOrgAdmin,
    },
  ];

  const visibleAdminItems = adminItems.filter((i) => i.show);

  const handleSwitchRole = async (targetRole: string) => {
    try {
      await finApi.switchContext(targetRole);
      window.location.reload();
    } catch (err: any) {
      toast.error(err?.message || "Gagal mengganti peran");
    }
  };

  const handleSwitchOrg = async (targetOrgId: string) => {
    try {
      await finApi.switchContext(undefined, targetOrgId);
      toast.success("Berhasil beralih organisasi");
      window.location.reload();
    } catch (err: any) {
      toast.error(err?.message || "Gagal beralih organisasi");
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-950 text-slate-100">
      {/* Sidebar */}
      <aside className="w-64 border-r border-slate-800/80 bg-slate-900/60 flex flex-col shrink-0">
        {/* Top Header */}
        <div className="p-5 border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center text-slate-950 font-black shadow-md shadow-amber-500/20">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="font-bold text-sm tracking-tight text-white leading-none flex items-center gap-1.5">
                <span>Sangsakala Finance</span>
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  {APP_VERSION}
                </span>
              </div>
              <div className="text-[10px] text-amber-400 font-semibold tracking-wider uppercase mt-1">
                {user.organization?.name || "Organisasi"}
              </div>
            </div>
          </div>
        </div>

        {/* User Context & Role Pill */}
        <div className="p-4 mx-3 my-3 bg-slate-950/80 border border-slate-800 rounded-xl">
          <div className="text-xs font-semibold text-white truncate">{user.fullName}</div>
          <div className="text-[11px] text-slate-400 truncate">{user.email}</div>

          <div className="mt-2.5 flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
            <span className="text-[10px] uppercase tracking-wider font-bold text-slate-500">Peran Aktif:</span>
            <span
              className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md border ${
                user.isPlatformAdmin
                  ? "bg-rose-500/10 text-rose-400 border-rose-500/30"
                  : "bg-amber-500/10 text-amber-400 border-amber-500/20"
              }`}
            >
              {user.isPlatformAdmin
                ? "Admin Sangsakala Finansial"
                : (ROLE_DEFINITIONS[user.activeRole]?.shortLabel || user.activeRole)}
            </span>
          </div>

          {user.allRoles.length > 1 && (
            <div className="mt-2">
              <select
                value={user.activeRole}
                onChange={(e) => handleSwitchRole(e.target.value)}
                className="w-full text-[11px] bg-slate-900 border border-slate-700 text-slate-300 rounded-lg p-1 outline-none cursor-pointer"
              >
                {user.allRoles.map((r, idx) => (
                  <option key={idx} value={r.role}>
                    Ganti Peran: {ROLE_DEFINITIONS[r.role]?.shortLabel || r.role.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Organization Switcher: Platform Admin sees all; Non-Platform Admin only sees dropdown if they have > 1 organization */}
          {user.isPlatformAdmin ? (
            organizations.length > 0 && (
              <div className="mt-2.5 pt-2 border-t border-slate-800/80">
                <span className="text-[10px] uppercase tracking-wider font-bold text-amber-500/80 block mb-1">
                  Konteks Organisasi (Master):
                </span>
                <select
                  value={user.organization?.id}
                  onChange={(e) => handleSwitchOrg(e.target.value)}
                  className="w-full text-[11px] bg-slate-900 border border-amber-500/30 text-amber-300 font-semibold rounded-lg p-1.5 outline-none cursor-pointer"
                >
                  {organizations.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.name}
                    </option>
                  ))}
                </select>
              </div>
            )
          ) : (
            organizations.length > 1 && (
              <div className="mt-2.5 pt-2 border-t border-slate-800/80">
                <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 block mb-1">
                  Ganti Organisasi:
                </span>
                <select
                  value={user.organization?.id}
                  onChange={(e) => handleSwitchOrg(e.target.value)}
                  className="w-full text-[11px] bg-slate-900 border border-slate-700 text-slate-200 font-medium rounded-lg p-1.5 outline-none cursor-pointer"
                >
                  {organizations.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.name}
                    </option>
                  ))}
                </select>
              </div>
            )
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 space-y-4 overflow-y-auto pb-4">
          {/* Section 1: Operasional Keuangan */}
          <div>
            <div className="px-3 pb-1.5 text-[10px] font-mono font-bold tracking-wider text-slate-500 uppercase">
              Operasional Keuangan
            </div>
            <div className="space-y-1">
              {operationalItems
                .filter((item) => item.show)
                .map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                        isActive
                          ? "bg-amber-500 text-slate-950 shadow-md shadow-amber-500/10 font-bold"
                          : item.highlight
                          ? "text-amber-300 hover:bg-slate-800/80 hover:text-white"
                          : "text-slate-400 hover:bg-slate-800/80 hover:text-white"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
            </div>
          </div>

          {/* Section 2: Pengaturan & Master Data */}
          {visibleAdminItems.length > 0 && (
            <div>
              <div className="px-3 pb-1.5 text-[10px] font-mono font-bold tracking-wider text-slate-500 uppercase">
                Pengaturan & Master Data
              </div>
              <div className="space-y-1">
                {visibleAdminItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                        isActive
                          ? "bg-amber-500 text-slate-950 shadow-md shadow-amber-500/10 font-bold"
                          : "text-slate-400 hover:bg-slate-800/80 hover:text-white"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </nav>

        {/* Logout */}
        <div className="p-3 border-t border-slate-800/80">
          <button
            onClick={() => finApi.logout()}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-400 hover:bg-rose-500/10 transition-all cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar Akun</span>
          </button>
          <div className="pt-2 text-center text-[10px] font-mono text-slate-600">
            Sangsakala Finance {APP_VERSION}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto bg-slate-950">
        <div className="p-8 max-w-7xl w-full mx-auto">{children}</div>
      </main>
    </div>
  );
}
