"use client";

import React, { useEffect, useState } from "react";
import { finApi, getStoredUser } from "@/lib/api";
import { AccessGuard } from "@/components/AccessGuard";
import { PageHeader } from "@/components/PageHeader";
import { BookOpen, RotateCcw, AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function JournalsPage() {
  const [journals, setJournals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [reversalModalId, setReversalModalId] = useState<string | null>(null);
  const [reversalReason, setReversalReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const user = getStoredUser();

  const loadData = () => {
    setLoading(true);
    finApi
      .getJournals()
      .then((res) => {
        setJournals(res.data || []);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleReversalSubmit = async () => {
    if (!reversalModalId || !reversalReason.trim()) {
      toast.warning("Alasan jurnal pembalik (reversal) wajib dicantumkan!");
      return;
    }

    setSubmitting(true);
    try {
      await finApi.reverseJournal(reversalModalId, reversalReason);
      setReversalModalId(null);
      setReversalReason("");
      loadData();
      toast.success("Jurnal pembalik berhasil dibukukan dan transaksi asal ditandai CANCELLED.");
    } catch (err: any) {
      toast.error(err?.message || "Gagal membuat jurnal pembalik");
    } finally {
      setSubmitting(false);
    }
  };

  const formatRupiah = (val: number) => "Rp " + (val || 0).toLocaleString("id-ID");

  const canReverse = user?.activeRole === "approver" || user?.activeRole === "org_admin";

  return (
    <AccessGuard allowedRoles={["org_admin", "treasurer", "approver", "auditor"]}>
      <div className="space-y-6">
        <PageHeader
          title="Buku Jurnal Umum (General Ledger)"
          description="Pencatatan akuntansi double-entry otomatis. Sesuai prinsip Zero-Deletion, transaksi tidak dihapus melainkan dikoreksi melalui jurnal pembalik (Reversal)."
          icon={BookOpen}
          allowedRoles={["org_admin", "treasurer", "approver", "auditor"]}
        />

      {loading ? (
        <div className="py-20 text-center text-slate-500 text-xs">Memuat buku jurnal...</div>
      ) : journals.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-slate-900/40 border border-slate-800/80">
          <p className="text-xs text-slate-400">Belum ada jurnal transaksi yang diposting.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {journals.map((j) => (
            <div
              key={j.id}
              className={`p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                j.isReversal
                  ? "bg-rose-950/20 border-rose-900/40"
                  : "bg-slate-900/80 border-slate-800"
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-slate-300">{j.journalNumber}</span>
                  {j.isReversal && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 uppercase">
                      Jurnal Pembalik (Reversal)
                    </span>
                  )}
                  <span className="text-[10px] text-slate-500">
                    {new Date(j.journalDate).toLocaleString("id-ID")}
                  </span>
                </div>

                <div className="text-xs font-semibold text-white">{j.description}</div>

                <div className="grid grid-cols-2 gap-4 text-xs pt-1">
                  <div>
                    <span className="text-slate-500">Debit (Masuk/Beban): </span>
                    <strong className="text-emerald-400">{j.accountDebit}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Kredit (Keluar/Pendapatan): </span>
                    <strong className="text-rose-400">{j.accountCredit}</strong>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <div className="text-base font-black text-white">{formatRupiah(parseFloat(j.amount))}</div>

                {canReverse && !j.isReversal && (
                  <button
                    onClick={() => {
                      setReversalModalId(j.id);
                      setReversalReason("");
                    }}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-rose-500/10 hover:text-rose-400 hover:border-rose-500/20 text-slate-400 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Jurnal Balik</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Reversal */}
      {reversalModalId && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <RotateCcw className="w-5 h-5 text-rose-400" />
                <span>Koreksi / Jurnal Pembalik (Reversal)</span>
              </h3>
              <button
                onClick={() => setReversalModalId(null)}
                className="text-slate-400 hover:text-white text-xs cursor-pointer"
              >
                Tutup
              </button>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Tindakan ini akan membuat jurnal pembalik otomatis yang menukar posisi debit dan kredit serta menandai
              transaksi asal sebagai <strong>CANCELLED</strong>. Data historis tetap utuh di audit trail.
            </p>

            <div className="space-y-3 text-xs">
              <label className="block text-slate-300 font-semibold mb-1">
                Alasan Koreksi / Pembatalan Jurnal:
              </label>
              <textarea
                rows={3}
                required
                value={reversalReason}
                onChange={(e) => setReversalReason(e.target.value)}
                placeholder="Contoh: Kesalahan input rekening tujuan atau pembatalan transaksi..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:border-rose-500 outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setReversalModalId(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleReversalSubmit}
                className="px-5 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-rose-500/20 cursor-pointer disabled:opacity-50"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Posting Jurnal Pembalik</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    </AccessGuard>
  );
}
