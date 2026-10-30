"use client";

import React, { useEffect, useState } from "react";
import { finApi } from "@/lib/api";
import { Users, Plus, CheckCircle2, Loader2 } from "lucide-react";

export default function FeesPage() {
  const [fees, setFees] = useState<any[]>([]);
  const [budgets, setBudgets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State
  const [recipientName, setRecipientName] = useState("");
  const [roleTitle, setRoleTitle] = useState("Wasit Line");
  const [workingDays, setWorkingDays] = useState(1);
  const [ratePerDay, setRatePerDay] = useState(250000);
  const [budgetId, setBudgetId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadData = () => {
    setLoading(true);
    Promise.all([finApi.getFees(), finApi.getBudgets()])
      .then(([feeRes, bgtRes]) => {
        setFees(feeRes.data || []);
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
    if (!recipientName.trim() || !budgetId || workingDays <= 0 || ratePerDay <= 0) {
      alert("Lengkapi seluruh data honorarium!");
      return;
    }

    setSubmitting(true);
    try {
      await finApi.createFee({
        recipientName,
        roleTitle,
        workingDays,
        ratePerDay,
        budgetId,
      });

      setIsModalOpen(false);
      setRecipientName("");
      loadData();
      alert("Pengajuan honorarium wasit/panitia berhasil diserahkan ke antrean persetujuan Ketua!");
    } catch (err: any) {
      alert(err?.message || "Gagal mengajukan fee");
    } finally {
      setSubmitting(false);
    }
  };

  const formatRupiah = (val: number) => "Rp " + (val || 0).toLocaleString("id-ID");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Honorarium Wasit & Panitia Lapangan</h1>
          <p className="text-xs text-slate-400 mt-1">
            Pengajuan dan pembayaran fee wasit line, wasit target, runner bantalan, dan scorer.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-amber-500/10 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Ajukan Fee Wasit/Panitia</span>
        </button>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-500 text-xs">Memuat daftar fee...</div>
      ) : fees.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-slate-900/40 border border-slate-800/80">
          <p className="text-xs text-slate-400">Belum ada pengajuan honorarium wasit/panitia.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {fees.map((item) => (
            <div
              key={item.transaction.id}
              className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-slate-300">
                    {item.transaction.transactionNumber}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                    {item.feeDetail?.roleTitle}
                  </span>
                  <span className="text-[10px] text-slate-500 font-semibold">
                    {item.transaction.status}
                  </span>
                </div>
                <div className="text-xs font-bold text-white">{item.feeDetail?.recipientName}</div>
                <div className="text-[11px] text-slate-400">
                  {item.feeDetail?.workingDays} Hari Kerja × {formatRupiah(parseFloat(item.feeDetail?.ratePerDay))}
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="text-base font-black text-amber-400">
                  {formatRupiah(parseFloat(item.feeDetail?.totalFee))}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  {new Date(item.transaction.transactionDate).toLocaleDateString("id-ID")}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Pengajuan Fee */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white">Ajukan Honorarium Wasit / Panitia</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white text-xs cursor-pointer">
                Tutup
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Nama Penerima Honor:</label>
                <input
                  type="text"
                  required
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Contoh: Coach Ahmad Fathoni"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:border-amber-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Peran / Penugasan:</label>
                <select
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:border-amber-500 outline-none"
                >
                  <option value="Wasit Line">Wasit Line</option>
                  <option value="Wasit Target">Wasit Target</option>
                  <option value="Runner Bantalan">Runner Bantalan</option>
                  <option value="Data Entry Scorer">Data Entry Scorer</option>
                  <option value="Panitia Venue">Panitia Venue & Logistik</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Jumlah Hari Kerja:</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={workingDays}
                    onChange={(e) => setWorkingDays(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:border-amber-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Tarif / Hari (Rp):</label>
                  <input
                    type="number"
                    required
                    value={ratePerDay}
                    onChange={(e) => setRatePerDay(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:border-amber-500 outline-none"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex justify-between items-center">
                <span className="text-slate-400">Total Honor:</span>
                <strong className="text-amber-400 text-sm">{formatRupiah(workingDays * ratePerDay)}</strong>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Pos Anggaran Beban:</label>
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
                  <span>Serahkan Pengajuan Fee</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
