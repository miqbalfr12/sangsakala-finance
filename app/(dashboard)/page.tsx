"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { finApi, getStoredUser } from "@/lib/api";
import { PageHeader } from "@/components/PageHeader";
import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Clock,
  ArrowRight,
  Building2,
} from "lucide-react";

export default function DashboardOverviewPage() {
  const [summary, setSummary] = useState<any>(null);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const user = getStoredUser();

  useEffect(() => {
    Promise.all([finApi.getSummary(), finApi.getAccounts()])
      .then(([sumRes, accRes]) => {
        setSummary(sumRes.data);
        setAccounts(accRes.data || []);
      })
      .catch((err) => console.error("Error loading dashboard data:", err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="py-20 flex justify-center items-center text-slate-500 text-xs">
        Memuat data ringkasan finansial...
      </div>
    );
  }

  const formatRupiah = (val: number) => {
    return "Rp " + (val || 0).toLocaleString("id-ID");
  };

  const isApprover = user?.activeRole === "approver" || user?.activeRole === "org_admin";
  const isTreasurer = user?.activeRole === "treasurer" || user?.activeRole === "org_admin";

  return (
    <div className="space-y-8">
      {/* Title */}
      <PageHeader
        title="Ringkasan Finansial"
        description="Pengawasan saldo berjalan, arus kas, pagu anggaran, dan antrean otorisasi."
        icon={Wallet}
        allowedRoles={["org_admin", "approver", "treasurer", "applicant", "auditor"]}
      />

      {/* Action Alerts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {isApprover && summary?.pendingQueue?.waitingApprovalCount > 0 && (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-amber-300">Menunggu Persetujuan Ketua</div>
                <div className="text-[11px] text-slate-300 mt-0.5">
                  Terdapat <strong className="text-white">{summary.pendingQueue.waitingApprovalCount} pengajuan</strong>{" "}
                  yang memerlukan otorisasi Anda.
                </div>
              </div>
            </div>
            <Link
              href="/approval"
              className="px-3.5 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold hover:bg-amber-400 transition-all flex items-center gap-1.5 shrink-0"
            >
              <span>Tinjau</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {isTreasurer && summary?.pendingQueue?.readyToPayCount > 0 && (
          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-emerald-300">Antrean Siap Bayar (Ready to Pay)</div>
                <div className="text-[11px] text-slate-300 mt-0.5">
                  <strong className="text-white">{summary.pendingQueue.readyToPayCount} transaksi</strong> telah
                  disetujui ketua (Total: {formatRupiah(summary.pendingQueue.readyToPayNominal)}).
                </div>
              </div>
            </div>
            <Link
              href="/ready-to-pay"
              className="px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-bold hover:bg-emerald-400 transition-all flex items-center gap-1.5 shrink-0"
            >
              <span>Bayar</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Total Saldo */}
        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Saldo Kas</span>
            <Wallet className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-black text-white mt-3">{formatRupiah(summary?.totalBalance)}</div>
          <div className="text-[11px] text-slate-500 mt-1">Tersebar di {accounts.length} akun bank/kas</div>
        </div>

        {/* Total Pemasukan */}
        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Pemasukan (Income)</span>
            <ArrowDownLeft className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-emerald-400 mt-3">{formatRupiah(summary?.totalIncome)}</div>
          <div className="text-[11px] text-slate-500 mt-1">Registrasi & penerimaan dana</div>
        </div>

        {/* Total Pengeluaran */}
        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Pengeluaran (Expense)</span>
            <ArrowUpRight className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-black text-rose-400 mt-3">{formatRupiah(summary?.totalExpense)}</div>
          <div className="text-[11px] text-slate-500 mt-1">Biaya terbayar lunas</div>
        </div>

        {/* Net Cash Flow */}
        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Arus Kas Bersih</span>
            <TrendingUp className="w-4 h-4 text-blue-400" />
          </div>
          <div className={`text-2xl font-black mt-3 ${summary?.netCashFlow >= 0 ? "text-blue-400" : "text-amber-400"}`}>
            {formatRupiah(summary?.netCashFlow)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Surplus / defisit berjalan</div>
        </div>
      </div>

      {/* Budget Burn Rate Bar */}
      <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">Monitoring Pagu Anggaran (Budget Overview)</h3>
            <p className="text-xs text-slate-400 mt-0.5">Penyerapan pos anggaran yang telah dialokasikan</p>
          </div>
          <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-slate-800 text-amber-400 border border-slate-700">
            {summary?.budgetOverview?.burnRatePercentage || 0}% Terpakai
          </span>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-slate-950 rounded-full h-3.5 p-0.5 flex overflow-hidden border border-slate-800">
          <div
            className="bg-emerald-500 h-full rounded-l-full transition-all"
            style={{
              width: `${Math.min(
                100,
                summary?.budgetOverview?.totalAllocated > 0
                  ? (summary.budgetOverview.totalPaid / summary.budgetOverview.totalAllocated) * 100
                  : 0
              )}%`,
            }}
            title="Realisasi Lunas"
          />
          <div
            className="bg-amber-500 h-full transition-all"
            style={{
              width: `${Math.min(
                100,
                summary?.budgetOverview?.totalAllocated > 0
                  ? (summary.budgetOverview.totalCommitted / summary.budgetOverview.totalAllocated) * 100
                  : 0
              )}%`,
            }}
            title="Komitmen Approved"
          />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2 text-xs">
          <div>
            <span className="text-slate-500 block">Total Pagu Dialokasikan:</span>
            <strong className="text-white">{formatRupiah(summary?.budgetOverview?.totalAllocated)}</strong>
          </div>
          <div>
            <span className="text-emerald-400 block">Sudah Cair (Actual Paid):</span>
            <strong className="text-emerald-400">{formatRupiah(summary?.budgetOverview?.totalPaid)}</strong>
          </div>
          <div>
            <span className="text-amber-400 block">Komitmen Menunggu Bayar:</span>
            <strong className="text-amber-400">{formatRupiah(summary?.budgetOverview?.totalCommitted)}</strong>
          </div>
          <div>
            <span className="text-slate-400 block">Sisa Pagu Tersedia:</span>
            <strong className="text-slate-200">{formatRupiah(summary?.budgetOverview?.totalRemaining)}</strong>
          </div>
        </div>
      </div>

      {/* Account List */}
      <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800">
        <h3 className="text-sm font-bold text-white mb-4">Rekening Kas & Penampung Resmi</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {accounts.map((acc) => (
            <div key={acc.id} className="p-4 rounded-xl bg-slate-950 border border-slate-800/80">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-400">{acc.bankName}</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-400 uppercase">
                  {acc.accountType}
                </span>
              </div>
              <div className="text-xs font-mono text-slate-300 mt-2 tracking-wider">{acc.accountNumber}</div>
              <div className="text-[11px] text-slate-500 truncate mt-0.5">a.n. {acc.accountHolder}</div>
              <div className="mt-3 pt-3 border-t border-slate-800/80 flex items-center justify-between">
                <span className="text-[10px] text-slate-500 uppercase font-semibold">Saldo:</span>
                <span className="text-sm font-black text-white">{formatRupiah(parseFloat(acc.currentBalance))}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
