"use client";

import React, { useEffect, useState } from "react";
import { finApi } from "@/lib/api";
import { AccessGuard } from "@/components/AccessGuard";
import { PageHeader } from "@/components/PageHeader";
import { PieChart, Plus, AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function BudgetsPage() {
  const [budgets, setBudgets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State
  const [categoryName, setCategoryName] = useState("");
  const [allocatedAmount, setAllocatedAmount] = useState<number>(0);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadData = () => {
    setLoading(true);
    finApi
      .getBudgets()
      .then((res) => {
        setBudgets(res.data || []);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryName.trim() || allocatedAmount <= 0) {
      toast.warning("Lengkapi nama pos dan nominal pagu!");
      return;
    }

    setSubmitting(true);
    try {
      await finApi.createBudget({
        categoryName,
        allocatedAmount,
        notes,
      });

      setIsModalOpen(false);
      setCategoryName("");
      setAllocatedAmount(0);
      setNotes("");
      loadData();
      toast.success("Pos anggaran baru berhasil dibuat");
    } catch (err: any) {
      toast.error(err?.message || "Gagal membuat pos anggaran");
    } finally {
      setSubmitting(false);
    }
  };

  const formatRupiah = (val: number) => "Rp " + (val || 0).toLocaleString("id-ID");

  return (
    <AccessGuard allowedRoles={["org_admin", "approver", "treasurer", "auditor"]}>
      <div className="space-y-6">
        <PageHeader
          title="Pagu & Pos Anggaran (Budgets)"
          description="Pengendalian pagu biaya operasional dan batas penyerapan anggaran per divisi."
          icon={PieChart}
          allowedRoles={["org_admin", "approver", "treasurer", "auditor"]}
          actions={
            <button
              onClick={() => setIsModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-amber-500/10 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Pos Anggaran</span>
            </button>
          }
        />

      {loading ? (
        <div className="py-20 text-center text-slate-500 text-xs">Memuat pos anggaran...</div>
      ) : budgets.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-slate-900/40 border border-slate-800/80">
          <p className="text-xs text-slate-400">Belum ada pos anggaran yang dibuat.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {budgets.map((b) => (
            <div key={b.id} className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white">{b.categoryName}</h3>
                  <div className="text-[11px] text-slate-400 mt-0.5">{b.notes || "Tanpa catatan"}</div>
                </div>
                <span
                  className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                    b.isOverBudget
                      ? "bg-rose-500/10 text-rose-400 border-rose-500/20"
                      : "bg-slate-800 text-slate-300 border-slate-700"
                  }`}
                >
                  {b.percentageUsed}% Terpakai
                </span>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-slate-950 rounded-full h-2.5 overflow-hidden border border-slate-800">
                <div
                  className={`h-full rounded-full transition-all ${
                    b.isOverBudget ? "bg-rose-500" : b.percentageUsed > 80 ? "bg-amber-500" : "bg-emerald-500"
                  }`}
                  style={{ width: `${Math.min(100, b.percentageUsed)}%` }}
                />
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/80 text-[11px]">
                <div>
                  <span className="text-slate-500 block">Pagu:</span>
                  <strong className="text-white">{formatRupiah(b.allocatedNumber)}</strong>
                </div>
                <div>
                  <span className="text-emerald-400 block">Cair:</span>
                  <strong className="text-emerald-400">{formatRupiah(b.actualNumber)}</strong>
                </div>
                <div>
                  <span className={`${b.isOverBudget ? "text-rose-400" : "text-slate-300"} block`}>
                    Sisa:
                  </span>
                  <strong className={b.isOverBudget ? "text-rose-400" : "text-white"}>
                    {formatRupiah(b.remainingNumber)}
                  </strong>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Tambah Pos Anggaran */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white">Tambah Pos Anggaran Baru</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white text-xs cursor-pointer">
                Tutup
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Nama Pos / Kategori Anggaran:</label>
                <input
                  type="text"
                  required
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                  placeholder="Contoh: Honor Wasit & Panitia Lapangan"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:border-amber-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Total Pagu Alokasi (Rp):</label>
                <input
                  type="number"
                  required
                  value={allocatedAmount || ""}
                  onChange={(e) => setAllocatedAmount(Number(e.target.value))}
                  placeholder="Contoh: 15000000"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:border-amber-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Catatan Alokasi:</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Keterangan alokasi anggaran..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:border-amber-500 outline-none"
                />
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
                  <span>Simpan Pagu Anggaran</span>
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
