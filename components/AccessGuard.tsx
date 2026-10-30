"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { finApi, getStoredUser, FinUser } from "@/lib/api";
import { getRoleInfo } from "@/lib/roles";
import {
  ShieldAlert,
  ArrowRight,
  RefreshCw,
  Home,
  Lock,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";

interface AccessGuardProps {
  allowedRoles?: string[];
  requirePlatformAdmin?: boolean;
  children: React.ReactNode;
}

export function AccessGuard({ allowedRoles = [], requirePlatformAdmin = false, children }: AccessGuardProps) {
  const [user, setUser] = useState<FinUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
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
      })
      .catch(() => {
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="p-16 flex flex-col items-center justify-center gap-3 text-slate-500">
        <div className="w-7 h-7 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-mono uppercase tracking-widest">
          Memeriksa Hak Akses...
        </span>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="p-8 text-center bg-slate-900/60 border border-slate-800 rounded-2xl">
        <p className="text-xs text-rose-400 font-semibold mb-3">Sesi autentikasi tidak ditemukan.</p>
        <Link
          href="/login"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 text-slate-950 hover:bg-amber-400"
        >
          Masuk ke Akun
        </Link>
      </div>
    );
  }

  const activeRole = user.activeRole;

  // 1. Guard Khusus Platform Admin (Admin Sangsakala Finansial)
  if (requirePlatformAdmin) {
    if (!user.isPlatformAdmin) {
      const currentRoleInfo = getRoleInfo(activeRole);
      const platformRoleInfo = getRoleInfo("platform_admin");

      return (
        <div className="py-12 px-4 max-w-2xl mx-auto">
          <div className="p-8 rounded-3xl bg-slate-900/80 border border-rose-500/20 shadow-2xl backdrop-blur-md text-center space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 mx-auto shadow-lg shadow-rose-500/10">
              <ShieldAlert className="w-8 h-8" />
            </div>

            <div>
              <span className="text-[10px] font-mono font-bold uppercase px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20 tracking-wider">
                Akses Ditolak / 403 Forbidden
              </span>
              <h2 className="text-xl font-bold text-white tracking-tight mt-3">
                Akses Khusus Admin Sangsakala Finansial
              </h2>
              <p className="text-xs text-slate-400 max-w-md mx-auto mt-2 leading-relaxed">
                Halaman ini merupakan pusat kendali multi-organisasi dan kepemilikan turnamen yang hanya dapat diakses oleh <strong className="text-slate-200">Admin Sangsakala Finansial</strong>. Admin Organisasi hanya berwenang mengelola data internal di lembaganya masing-masing.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 text-left space-y-3">
              <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-800">
                <span className="text-slate-400">Peran Anda Saat Ini:</span>
                <span className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded border ${currentRoleInfo.badgeClass}`}>
                  {currentRoleInfo.fullLabel}
                </span>
              </div>

              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-bold mb-2">
                  Peran yang Berwenang Mengakses Halaman Ini:
                </div>
                <div>
                  <span className={`inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-1 rounded-lg border font-semibold ${platformRoleInfo.badgeClass}`}>
                    <Lock className="w-3 h-3 opacity-70" />
                    <span>{platformRoleInfo.fullLabel}</span>
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-center">
              <Link
                href="/"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition-all"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Kembali ke Ringkasan</span>
              </Link>
            </div>
          </div>
        </div>
      );
    }

    // Jika user adalah Platform Admin, izinkan akses langsung ke halaman Platform
    return <>{children}</>;
  }

  // 2. Standard Role Guard (Platform Admin juga selalu memiliki izin akses)
  const isAuthorized = user.isPlatformAdmin || allowedRoles.length === 0 || allowedRoles.includes(activeRole);

  if (isAuthorized) {
    return <>{children}</>;
  }

  const currentRoleInfo = getRoleInfo(activeRole);

  // Periksa apakah user memiliki peran lain yang diizinkan untuk halaman ini
  const alternateRoles = user.allRoles
    .map((r) => r.role)
    .filter((r) => allowedRoles.includes(r));

  const handleQuickSwitch = async (targetRole: string) => {
    try {
      setSwitching(true);
      await finApi.switchContext(targetRole);
      toast.success(`Berhasil berpindah ke peran ${getRoleInfo(targetRole).shortLabel}`);
      window.location.reload();
    } catch (err: any) {
      toast.error(err?.message || "Gagal berpindah peran");
      setSwitching(false);
    }
  };

  return (
    <div className="py-12 px-4 max-w-2xl mx-auto">
      <div className="p-8 rounded-3xl bg-slate-900/80 border border-rose-500/20 shadow-2xl backdrop-blur-md text-center space-y-6">
        {/* Shield Icon Header */}
        <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 mx-auto shadow-lg shadow-rose-500/10">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <div>
          <span className="text-[10px] font-mono font-bold uppercase px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20 tracking-wider">
            Akses Terbatas / 403 Forbidden
          </span>
          <h2 className="text-xl font-bold text-white tracking-tight mt-3">
            Otoritas Tidak Memenuhi Syarat
          </h2>
          <p className="text-xs text-slate-400 max-w-md mx-auto mt-2 leading-relaxed">
            Halaman ini dilindungi oleh prinsip baku <strong className="text-slate-200">Separation of Duties (SoD)</strong> untuk menjamin integritas pembukuan dan kepatuhan audit organisasi.
          </p>
        </div>

        {/* Status Box */}
        <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 text-left space-y-3">
          <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-800">
            <span className="text-slate-400">Peran Aktif Anda Saat Ini:</span>
            <span className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded border ${currentRoleInfo.badgeClass}`}>
              {currentRoleInfo.fullLabel}
            </span>
          </div>

          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-bold mb-2">
              Peran yang Berwenang Mengakses Halaman Ini:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {allowedRoles.map((rc) => {
                const info = getRoleInfo(rc);
                return (
                  <span
                    key={rc}
                    className={`inline-flex items-center gap-1 text-[11px] font-mono px-2.5 py-1 rounded-lg border font-semibold ${info.badgeClass}`}
                  >
                    <Lock className="w-3 h-3 opacity-70" />
                    <span>{info.fullLabel}</span>
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        {/* Quick Switch or Back Actions */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          {alternateRoles.length > 0 ? (
            <div className="w-full sm:w-auto flex flex-col sm:flex-row items-center gap-2">
              {alternateRoles.map((altRole) => {
                const altInfo = getRoleInfo(altRole);
                return (
                  <button
                    key={altRole}
                    onClick={() => handleQuickSwitch(altRole)}
                    disabled={switching}
                    className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-amber-500 text-slate-950 hover:bg-amber-400 shadow-md shadow-amber-500/20 cursor-pointer transition-all disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${switching ? "animate-spin" : ""}`} />
                    <span>Pindah ke Peran: {altInfo.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="text-[11px] text-slate-500 italic">
              Akun Anda tidak memiliki peran yang diizinkan untuk menu ini.
            </div>
          )}

          <Link
            href="/"
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition-all"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Kembali ke Ringkasan</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
