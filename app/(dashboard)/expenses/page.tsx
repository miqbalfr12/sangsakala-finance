"use client";

import React, { useEffect, useState } from "react";
import { finApi, getStoredUser } from "@/lib/api";
import { AccessGuard } from "@/components/AccessGuard";
import { PageHeader } from "@/components/PageHeader";
import {
  ArrowUpRight,
  Plus,
  Clock,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<any[]>([]);
  const [budgets, setBudgets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State
  const [budgetId, setBudgetId] = useState("");
  const [requestedAmount, setRequestedAmount] = useState<number>(0);
  const [vendorName, setVendorName] = useState("");
  const [destinationBank, setDestinationBank] = useState("");
  const [destinationAccount, setDestinationAccount] = useState("");
  const [destinationHolder, setDestinationHolder] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadData = () => {
    setLoading(true);
    Promise.all([finApi.getExpenses(), finApi.getBudgets()])
      .then(([expRes, bgtRes]) => {
        setExpenses(expRes.data || []);
        const b = bgtRes.data || [];
        setBudgets(b);
        if (b.length > 0 && !budgetId) {
          setBudgetId(b[0].id);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!budgetId || requestedAmount <= 0) {
      toast.warning("Pilih pos anggaran dan masukkan nominal yang valid!");
      return;
    }

    setSubmitting(true);
    try {
      const res = await finApi.createExpense({
        budgetId,
        requestedAmount,
        vendorName,
        destinationBank,
        destinationAccount,
        destinationHolder,
        notes,
      });

      if (res.isOverBudgetWarning) {
        toast.warning(
          "Peringatan: Pengajuan melebihi sisa pagu anggaran (Over-budget warning), namun tetap diserahkan untuk pertimbangan Ketua."
        );
      } else {
        toast.success("Pengajuan biaya berhasil didaftarkan untuk verifikasi Ketua");
      }

      setIsModalOpen(false);
      setRequestedAmount(0);
      setNotes("");
      loadData();
    } catch (err: any) {
      toast.error(err?.message || "Gagal membuat pengajuan pengeluaran");
    } finally {
      setSubmitting(false);
    }
  };

  const formatRupiah = (val: number) => "Rp " + (val || 0).toLocaleString("id-ID");

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "WAITING_APPROVAL":
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">Menunggu Approval</span>;
      case "READY_TO_PAY":
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">Siap Bayar</span>;
      case "POSTED":
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">Lunas / Posted</span>;
      case "REJECTED":
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">Ditolak</span>;
      default:
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-400">{status}</span>;
    }
  };

  return (
    <AccessGuard allowedRoles={["org_admin", "approver", "treasurer", "applicant"]}>
      <div className="space-y-6">
        <PageHeader
          title="Daftar Pengajuan Biaya"
          description="Pengajuan kebutuhan logistik, perlengkapan, dan belanja operasional event."
          icon={ArrowUpRight}
          allowedRoles={["org_admin", "approver", "treasurer", "applicant"]}
          actions={
            <button
              onClick={() => setIsModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-amber-500/10 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Buat Pengajuan Baru</span>
            </button>
          }
        />

      {loading ? (
        <div className="py-20 text-center text-slate-500 text-xs">Memuat data pengajuan...</div>
      ) : expenses.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-slate-900/40 border border-slate-800/80">
          <p className="text-xs text-slate-400">Belum ada data pengajuan biaya.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {expenses.map((item) => (
            <div
              key={item.transaction.id}
              className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-slate-300">
                    {item.transaction.transactionNumber}
                  </span>
                  {getStatusBadge(item.transaction.status)}
                  <span className="text-[10px] text-slate-500">
                    Pos: {item.budget?.categoryName || "Umum"}
                  </span>
                </div>
                <div className="text-xs font-semibold text-white">{item.transaction.notes}</div>
                <div className="text-[11px] text-slate-400">
                  Rekening: {item.expenseDetail?.destinationBank} - {item.expenseDetail?.destinationAccount} (a.n.{" "}
                  {item.expenseDetail?.destinationHolder})
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="text-sm font-black text-amber-400">
                  {formatRupiah(parseFloat(item.expenseDetail?.requestedAmount || item.transaction.amount))}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  {new Date(item.transaction.transactionDate).toLocaleDateString("id-ID")}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Buat Pengajuan */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white">Buat Pengajuan Pengeluaran Baru</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white text-xs cursor-pointer">
                Tutup
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Pilih Pos Anggaran:</label>
                <select
                  required
                  value={budgetId}
                  onChange={(e) => setBudgetId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:border-amber-500 outline-none"
                >
                  {budgets.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.categoryName} (Sisa: {formatRupiah(b.remainingNumber)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Nominal yang Diajukan (Rp):</label>
                <input
                  type="number"
                  required
                  value={requestedAmount || ""}
                  onChange={(e) => setRequestedAmount(Number(e.target.value))}
                  placeholder="Contoh: 1500000"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:border-amber-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Uraian / Keterangan Kebutuhan:</label>
                <textarea
                  rows={2}
                  required
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Jelaskan peruntukan dana secara rinci..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:border-amber-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Nama Vendor / Toko:</label>
                  <input
                    type="text"
                    value={vendorName}
                    onChange={(e) => setVendorName(e.target.value)}
                    placeholder="Contoh: Toko Olahraga Garut"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:border-amber-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Bank Tujuan Transfer:</label>
                  <input
                    type="text"
                    required
                    value={destinationBank}
                    onChange={(e) => setDestinationBank(e.target.value)}
                    placeholder="Contoh: BCA, BSI, BRI"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:border-amber-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Nomor Rekening Tujuan:</label>
                  <input
                    type="text"
                    required
                    value={destinationAccount}
                    onChange={(e) => setDestinationAccount(e.target.value)}
                    placeholder="Nomor rekening"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:border-amber-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Atas Nama Pemilik Rekening:</label>
                  <input
                    type="text"
                    required
                    value={destinationHolder}
                    onChange={(e) => setDestinationHolder(e.target.value)}
                    placeholder="Nama di buku tabungan"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:border-amber-500 outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Serahkan Pengajuan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
    </AccessGuard>
  );
}
