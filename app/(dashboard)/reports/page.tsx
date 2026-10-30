"use client";

import React, { useEffect, useState } from "react";
import { finApi, getStoredUser } from "@/lib/api";
import { PageHeader } from "@/components/PageHeader";
import { FileSpreadsheet, Printer, Download, TrendingUp, Building2, CheckCircle2 } from "lucide-react";

export default function ReportsPage() {
  const [summary, setSummary] = useState<any>(null);
  const [budgets, setBudgets] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const user = getStoredUser();

  useEffect(() => {
    Promise.all([finApi.getSummary(), finApi.getBudgets(), finApi.getAccounts()])
      .then(([sumRes, bgtRes, accRes]) => {
        setSummary(sumRes.data);
        setBudgets(bgtRes.data || []);
        setAccounts(accRes.data || []);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const formatRupiah = (val: number) => "Rp " + (val || 0).toLocaleString("id-ID");

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  if (loading) {
    return <div className="py-20 text-center text-slate-500 text-xs">Memuat laporan keuangan...</div>;
  }

  return (
    <div className="space-y-6 print:text-black print:bg-white">
      {/* Header & Print Action */}
      <div className="print:hidden">
        <PageHeader
          title="Laporan Keuangan & Akuntabilitas"
          description={`Rekapitulasi resmi arus kas, realisasi anggaran, dan posisi saldo kas per tanggal ${new Date().toLocaleDateString("id-ID")}.`}
          icon={FileSpreadsheet}
          allowedRoles={["org_admin", "approver", "treasurer", "auditor", "applicant"]}
          actions={
            <button
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center gap-2 border border-slate-700 cursor-pointer"
            >
              <Printer className="w-4 h-4 text-amber-400" />
              <span>Cetak / Ekspor PDF</span>
            </button>
          }
        />
      </div>

      {/* Printable Report Sheet */}
      <div className="p-8 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-6 print:border-none print:p-0 print:bg-transparent">
        {/* Report Letterhead */}
        <div className="border-b border-slate-800 pb-5 text-center">
          <h2 className="text-lg font-black tracking-wider uppercase text-white print:text-black">
            LAPORAN KEUANGAN & REALISASI ANGGARAN
          </h2>
          <h3 className="text-sm font-bold text-amber-400 print:text-gray-800 mt-1">
            {user?.organization?.name || "SANGSAKALA ARCHERY ECOSYSTEM"}
          </h3>
          <p className="text-[11px] text-slate-400 print:text-gray-600 mt-0.5">
            Periode: s.d. {new Date().toLocaleDateString("id-ID", { dateStyle: "long" })}
          </p>
        </div>

        {/* Executive Summary Table */}
        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 print:text-black">
            1. Ringkasan Arus Kas (Cash Flow Summary)
          </h4>
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 print:border-gray-300">
              <span className="text-slate-500 block">Total Penerimaan Dana:</span>
              <strong className="text-emerald-400 text-base block mt-1">{formatRupiah(summary?.totalIncome)}</strong>
            </div>
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 print:border-gray-300">
              <span className="text-slate-500 block">Total Realisasi Pengeluaran:</span>
              <strong className="text-rose-400 text-base block mt-1">{formatRupiah(summary?.totalExpense)}</strong>
            </div>
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 print:border-gray-300">
              <span className="text-slate-500 block">Saldo Kas Berjalan:</span>
              <strong className="text-white print:text-black text-base block mt-1">
                {formatRupiah(summary?.totalBalance)}
              </strong>
            </div>
          </div>
        </div>

        {/* Realization Table */}
        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 print:text-black">
            2. Realisasi Pagu Anggaran per Pos (Budget Realization)
          </h4>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-950 text-slate-400 print:text-black border-b border-slate-800">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Nama Pos Anggaran</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Pagu Dialokasikan</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Realisasi Cair</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Komitmen Pending</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Sisa Pagu</th>
                  <th className="py-2.5 px-3 font-semibold text-center">Persentase</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300 print:text-black">
                {budgets.map((b) => (
                  <tr key={b.id}>
                    <td className="py-2.5 px-3 font-medium text-white print:text-black">{b.categoryName}</td>
                    <td className="py-2.5 px-3 text-right">{formatRupiah(b.allocatedNumber)}</td>
                    <td className="py-2.5 px-3 text-right text-emerald-400">{formatRupiah(b.actualNumber)}</td>
                    <td className="py-2.5 px-3 text-right text-amber-400">{formatRupiah(b.committedNumber)}</td>
                    <td className="py-2.5 px-3 text-right font-bold">{formatRupiah(b.remainingNumber)}</td>
                    <td className="py-2.5 px-3 text-center">{b.percentageUsed}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bank Accounts Breakdown */}
        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 print:text-black">
            3. Rincian Saldo per Rekening Kas/Bank
          </h4>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-950 text-slate-400 print:text-black border-b border-slate-800">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Bank / Kas</th>
                  <th className="py-2.5 px-3 font-semibold">Nomor Rekening</th>
                  <th className="py-2.5 px-3 font-semibold">Atas Nama</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Saldo Saat Ini</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300 print:text-black">
                {accounts.map((acc) => (
                  <tr key={acc.id}>
                    <td className="py-2.5 px-3 font-medium text-white print:text-black">{acc.bankName}</td>
                    <td className="py-2.5 px-3 font-mono">{acc.accountNumber}</td>
                    <td className="py-2.5 px-3">{acc.accountHolder}</td>
                    <td className="py-2.5 px-3 text-right font-bold text-white print:text-black">
                      {formatRupiah(parseFloat(acc.currentBalance))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Signatures */}
        <div className="grid grid-cols-2 gap-8 pt-10 text-center text-xs print:text-black">
          <div>
            <div className="text-slate-400 print:text-gray-600">Disusun oleh:</div>
            <div className="mt-1 font-bold text-white print:text-black">Bendahara Pelaksana</div>
            <div className="mt-14 font-semibold text-slate-300 print:text-black">( _________________________ )</div>
          </div>
          <div>
            <div className="text-slate-400 print:text-gray-600">Disahkan dan Disetujui oleh:</div>
            <div className="mt-1 font-bold text-white print:text-black">Ketua / Penanggung Jawab</div>
            <div className="mt-14 font-semibold text-slate-300 print:text-black">( _________________________ )</div>
          </div>
        </div>
      </div>
    </div>
  );
}
