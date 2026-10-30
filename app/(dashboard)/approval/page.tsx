"use client";

import React, { useEffect, useState } from "react";
import { finApi, getStoredUser } from "@/lib/api";
import { AccessGuard } from "@/components/AccessGuard";
import { PageHeader } from "@/components/PageHeader";
import {
  CheckCircle2,
  XCircle,
  RotateCcw,
  Clock,
  AlertTriangle,
  FileText,
  Building,
  Check,
  X,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

export default function ApprovalQueuePage() {
  const [expenses, setExpenses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<any | null>(null);
  const [decisionModal, setDecisionModal] = useState<"APPROVE" | "REJECT" | "REQUEST_REVISION" | null>(null);
  const [approvedAmount, setApprovedAmount] = useState<number>(0);
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const user = getStoredUser();

  const loadData = () => {
    setLoading(true);
    finApi
      .getExpenses("WAITING_APPROVAL")
      .then((res) => {
        setExpenses(res.data || []);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const openDecisionModal = (item: any, type: "APPROVE" | "REJECT" | "REQUEST_REVISION") => {
    setSelectedItem(item);
    setDecisionModal(type);
    setApprovedAmount(parseFloat(item.expenseDetail?.requestedAmount || item.transaction?.amount));
    setReason("");
  };

  const handleDecisionSubmit = async () => {
    if (!selectedItem || !decisionModal) return;
    if (!reason.trim()) {
      toast.warning("Catatan / alasan keputusan wajib dicantumkan!");
      return;
    }

    setSubmitting(true);
    try {
      await finApi.decideExpense(
        selectedItem.transaction.id,
        decisionModal,
        decisionModal === "APPROVE" ? approvedAmount : undefined,
        reason
      );
      setDecisionModal(null);
      setSelectedItem(null);
      loadData();
      toast.success(
        decisionModal === "APPROVE"
          ? "Pengajuan berhasil disetujui & dialihkan ke Siap Bayar"
          : decisionModal === "REJECT"
          ? "Pengajuan berhasil ditolak"
          : "Permintaan revisi berhasil dikirim ke pemohon"
      );
    } catch (err: any) {
      toast.error(err?.message || "Gagal memproses keputusan approval");
    } finally {
      setSubmitting(false);
    }
  };

  const formatRupiah = (val: number) => "Rp " + (val || 0).toLocaleString("id-ID");

  return (
    <AccessGuard allowedRoles={["org_admin", "approver"]}>
      <div className="space-y-6">
        <PageHeader
          title="Antrean Persetujuan Pengeluaran"
          description="Daftar pengajuan biaya dan pengadaan yang menunggu otorisasi sebelum masuk ke antrean bayar Bendahara."
          icon={CheckCircle2}
          allowedRoles={["org_admin", "approver"]}
        />

      {loading ? (
        <div className="py-20 text-center text-slate-500 text-xs">Memuat antrean persetujuan...</div>
      ) : expenses.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-slate-900/40 border border-slate-800/80">
          <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center mx-auto mb-3">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-white">Semua Pengajuan Telah Ditinjau</h3>
          <p className="text-xs text-slate-400 mt-1">Tidak ada pengajuan yang berstatus WAITING_APPROVAL saat ini.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {expenses.map((item) => {
            const isSelf = item.transaction.createdById === user?.id;
            const reqAmt = parseFloat(item.expenseDetail?.requestedAmount || item.transaction?.amount);

            return (
              <div
                key={item.transaction.id}
                className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:border-slate-700 transition-all"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-amber-400">
                      {item.transaction.transactionNumber}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-semibold">
                      {item.budget?.categoryName || "Umum"}
                    </span>
                    {isSelf && (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20 font-bold">
                        Pengajuan Sendiri (Dilarang Self-Approval)
                      </span>
                    )}
                  </div>

                  <div className="text-sm font-semibold text-white">{item.transaction.notes}</div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                    <div>
                      Vendor/Penerima: <strong className="text-slate-200">{item.expenseDetail?.vendorName || "-"}</strong>
                    </div>
                    <div>
                      Rekening:{" "}
                      <strong className="text-slate-200">
                        {item.expenseDetail?.destinationBank} - {item.expenseDetail?.destinationAccount} (a.n.{" "}
                        {item.expenseDetail?.destinationHolder})
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col md:items-end gap-3 shrink-0">
                  <div className="text-xl font-black text-amber-400">{formatRupiah(reqAmt)}</div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openDecisionModal(item, "REQUEST_REVISION")}
                      disabled={isSelf}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold flex items-center gap-1.5 transition-all disabled:opacity-40 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                      <span>Revisi</span>
                    </button>

                    <button
                      onClick={() => openDecisionModal(item, "REJECT")}
                      disabled={isSelf}
                      className="px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 text-xs font-bold flex items-center gap-1.5 transition-all disabled:opacity-40 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Tolak</span>
                    </button>

                    <button
                      onClick={() => openDecisionModal(item, "APPROVE")}
                      disabled={isSelf}
                      className="px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-500/10 transition-all disabled:opacity-40 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Setujui</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Decision Modal */}
      {decisionModal && selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white">
                {decisionModal === "APPROVE" && "Setujui Pengajuan (Approve)"}
                {decisionModal === "REJECT" && "Tolak Pengajuan (Reject)"}
                {decisionModal === "REQUEST_REVISION" && "Minta Revisi Pengajuan"}
              </h3>
              <button
                onClick={() => setDecisionModal(null)}
                className="text-slate-400 hover:text-white text-xs cursor-pointer"
              >
                Tutup
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                <div className="text-slate-400">Nomor: {selectedItem.transaction.transactionNumber}</div>
                <div className="font-semibold text-white">{selectedItem.transaction.notes}</div>
                <div className="text-amber-400 font-bold">
                  Nominal Pengajuan:{" "}
                  {formatRupiah(parseFloat(selectedItem.expenseDetail?.requestedAmount || selectedItem.transaction.amount))}
                </div>
              </div>

              {decisionModal === "APPROVE" && (
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Nominal Disetujui (Dapat Disesuaikan):
                  </label>
                  <input
                    type="number"
                    value={approvedAmount}
                    onChange={(e) => setApprovedAmount(Number(e.target.value))}
                    max={parseFloat(selectedItem.expenseDetail?.requestedAmount)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:border-amber-500 outline-none"
                  />
                  <span className="text-[10px] text-slate-500 block mt-1">
                    *Nominal tidak boleh melebihi pengajuan awal.
                  </span>
                </div>
              )}

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Catatan / Alasan Keputusan:
                </label>
                <textarea
                  rows={3}
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Tuliskan catatan otorisasi resmi..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:border-amber-500 outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDecisionModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleDecisionSubmit}
                className={`px-5 py-2 rounded-xl text-xs font-bold text-slate-950 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                  decisionModal === "APPROVE"
                    ? "bg-emerald-500 hover:bg-emerald-400"
                    : decisionModal === "REJECT"
                    ? "bg-rose-500 text-white hover:bg-rose-400"
                    : "bg-amber-500 hover:bg-amber-400"
                }`}
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Konfirmasi Keputusan</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    </AccessGuard>
  );
}
