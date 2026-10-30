"use client";

import React, { useEffect, useState } from "react";
import { finApi } from "@/lib/api";
import { AccessGuard } from "@/components/AccessGuard";
import { PageHeader } from "@/components/PageHeader";
import { ArrowDownLeft, Plus, CheckCircle2, Building, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function IncomePage() {
  const [incomes, setIncomes] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State
  const [accountId, setAccountId] = useState("");
  const [amount, setAmount] = useState<number>(0);
  const [sourceType, setSourceType] = useState<"SPONSOR" | "DONATION" | "MERCHANDISE" | "REGISTRATION">("SPONSOR");
  const [notes, setNotes] = useState("");
  const [paymentReference, setPaymentReference] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadData = () => {
    setLoading(true);
    Promise.all([finApi.getIncome(), finApi.getAccounts()])
      .then(([incRes, accRes]) => {
        setIncomes(incRes.data || []);
        const accs = accRes.data || [];
        setAccounts(accs);
        if (accs.length > 0 && !accountId) {
          setAccountId(accs[0].id);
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
    if (!accountId || amount <= 0) {
      toast.warning("Pilih rekening penampung dan masukkan nominal valid!");
      return;
    }

    setSubmitting(true);
    try {
      await finApi.createManualIncome({
        accountId,
        amount,
        sourceType,
        notes,
        paymentReference,
        paymentMethod: "TRANSFER_MANUAL",
      });

      setIsModalOpen(false);
      setAmount(0);
      setNotes("");
      setPaymentReference("");
      loadData();
      toast.success("Pemasukan dana berhasil dibukukan dan jurnal kas terposting!");
    } catch (err: any) {
      toast.error(err?.message || "Gagal mencatat pemasukan");
    } finally {
      setSubmitting(false);
    }
  };

  const formatRupiah = (val: number) => "Rp " + (val || 0).toLocaleString("id-ID");

  return (
    <AccessGuard allowedRoles={["org_admin", "treasurer", "auditor"]}>
      <div className="space-y-6">
        <PageHeader
          title="Penerimaan & Pemasukan Dana"
          description="Riwayat uang masuk dari tiket pendaftaran peserta, sponsorship, donasi, dan merchandise."
          icon={ArrowDownLeft}
          allowedRoles={["org_admin", "treasurer", "auditor"]}
          actions={
            <button
              onClick={() => setIsModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-500/10 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Catat Pemasukan Manual</span>
            </button>
          }
        />

      {loading ? (
        <div className="py-20 text-center text-slate-500 text-xs">Memuat riwayat pemasukan...</div>
      ) : incomes.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-slate-900/40 border border-slate-800/80">
          <p className="text-xs text-slate-400">Belum ada riwayat pemasukan dana.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {incomes.map((item) => (
            <div
              key={item.transaction.id}
              className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-slate-300">
                    {item.transaction.transactionNumber}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    {item.transaction.sourceType}
                  </span>
                  <span className="text-[10px] text-slate-500 font-semibold uppercase">
                    Via {item.transaction.paymentMethod}
                  </span>
                </div>
                <div className="text-xs font-semibold text-white">{item.transaction.notes}</div>
                <div className="text-[11px] text-slate-400">
                  Rekening Masuk: {item.account?.bankName} - {item.account?.accountNumber} (Ref:{" "}
                  {item.transaction.paymentReference || "-"})
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="text-base font-black text-emerald-400">
                  +{formatRupiah(parseFloat(item.transaction.amount))}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  {new Date(item.transaction.transactionDate).toLocaleDateString("id-ID")}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Pemasukan Manual */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white">Catat Pemasukan Dana Manual</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white text-xs cursor-pointer">
                Tutup
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Pilih Rekening Penampung Kas/Bank:</label>
                <select
                  required
                  value={accountId}
                  onChange={(e) => setAccountId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:border-emerald-500 outline-none"
                >
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.bankName} - {acc.accountNumber} (Saldo: {formatRupiah(parseFloat(acc.currentBalance))})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Sumber Dana:</label>
                  <select
                    value={sourceType}
                    onChange={(e: any) => setSourceType(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:border-emerald-500 outline-none"
                  >
                    <option value="SPONSOR">Sponsorship</option>
                    <option value="DONATION">Donasi / Bantuan</option>
                    <option value="MERCHANDISE">Penjualan Merchandise</option>
                    <option value="REGISTRATION">Pendaftaran Manual</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Nominal Penerimaan (Rp):</label>
                  <input
                    type="number"
                    required
                    value={amount || ""}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    placeholder="Contoh: 10000000"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:border-emerald-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Keterangan Sumber / Pihak Pengirim:</label>
                <textarea
                  rows={2}
                  required
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Bantuan dana sponsor dari Bank BSI Cabang Garut..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:border-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Nomor Referensi Mutasi / Bukti:</label>
                <input
                  type="text"
                  value={paymentReference}
                  onChange={(e) => setPaymentReference(e.target.value)}
                  placeholder="Contoh: BSI-CR-99211"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:border-emerald-500 outline-none"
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
                  className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Posting Penerimaan Kas</span>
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
