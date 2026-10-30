"use client";

import React, { useEffect, useState } from "react";
import { finApi, getStoredUser } from "@/lib/api";
import {
  Wallet,
  CheckCircle2,
  AlertTriangle,
  Upload,
  ArrowRight,
  Loader2,
  Building,
} from "lucide-react";

export default function ReadyToPayQueuePage() {
  const [items, setItems] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [payModalItem, setPayModalItem] = useState<any | null>(null);

  // Form State
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [paidAmount, setPaidAmount] = useState<number>(0);
  const [paymentReference, setPaymentReference] = useState("");
  const [proofFileUrl, setProofFileUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const user = getStoredUser();

  const loadData = () => {
    setLoading(true);
    Promise.all([finApi.getExpenses("READY_TO_PAY"), finApi.getAccounts()])
      .then(([expRes, accRes]) => {
        setItems(expRes.data || []);
        const accs = accRes.data || [];
        setAccounts(accs);
        if (accs.length > 0 && !selectedAccountId) {
          setSelectedAccountId(accs[0].id);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const openPayModal = (item: any) => {
    setPayModalItem(item);
    const approved = parseFloat(item.expenseDetail?.approvedAmount || item.transaction?.amount);
    setPaidAmount(approved);
    setPaymentReference("");
    setProofFileUrl("");
    setNotes(`Pelunasan transfer ${item.expenseDetail?.destinationBank} an ${item.expenseDetail?.destinationHolder}`);
  };

  const handlePaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModalItem || !selectedAccountId) return;

    if (!paymentReference.trim()) {
      alert("Nomor referensi / bukti transfer bank wajib diisi!");
      return;
    }
    if (!proofFileUrl.trim()) {
      alert("Tautan berkas bukti transfer wajib diisi!");
      return;
    }

    setSubmitting(true);
    try {
      await finApi.payExpense(payModalItem.transaction.id, {
        accountId: selectedAccountId,
        paidAmount,
        paymentReference,
        proofFileUrl,
        notes,
      });

      setPayModalItem(null);
      loadData();
      alert("Pembayaran berhasil dibukukan dan jurnal kas otomatis diposting!");
    } catch (err: any) {
      alert(err?.message || "Gagal mengeksekusi pembayaran");
    } finally {
      setSubmitting(false);
    }
  };

  const formatRupiah = (val: number) => "Rp " + (val || 0).toLocaleString("id-ID");

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            Kasir / Bendahara
          </span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-white mt-2">Antrean Siap Bayar (Ready to Pay)</h1>
        <p className="text-xs text-slate-400 mt-1">
          Pengeluaran yang telah disahkan oleh Ketua/Approver dan siap dieksekusi transfer pembayarannya.
        </p>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-500 text-xs">Memuat antrean pembayaran...</div>
      ) : items.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-slate-900/40 border border-slate-800/80">
          <div className="w-12 h-12 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-white">Tidak Ada Antrean Siap Bayar</h3>
          <p className="text-xs text-slate-400 mt-1">Semua transaksi yang disetujui telah dibayar lunas.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const isApproverUser = item.transaction.approvedById === user?.id;
            const approvedAmt = parseFloat(item.expenseDetail?.approvedAmount || item.transaction?.amount);

            return (
              <div
                key={item.transaction.id}
                className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:border-slate-700 transition-all"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-emerald-400">
                      {item.transaction.transactionNumber}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold uppercase">
                      READY TO PAY
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-semibold">
                      {item.budget?.categoryName || "Umum"}
                    </span>
                    {isApproverUser && (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20 font-bold">
                        Pemberi Approval (Dilarang Membayar Sendiri)
                      </span>
                    )}
                  </div>

                  <div className="text-sm font-semibold text-white">{item.transaction.notes}</div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                    <div>
                      Tujuan Transfer:{" "}
                      <strong className="text-white">
                        {item.expenseDetail?.destinationBank} - {item.expenseDetail?.destinationAccount}
                      </strong>
                    </div>
                    <div>
                      Atas Nama: <strong className="text-white">{item.expenseDetail?.destinationHolder}</strong>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col md:items-end gap-3 shrink-0">
                  <div className="text-xl font-black text-emerald-400">{formatRupiah(approvedAmt)}</div>

                  <button
                    onClick={() => openPayModal(item)}
                    disabled={isApproverUser}
                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-slate-950 text-xs font-bold flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition-all disabled:opacity-40 cursor-pointer"
                  >
                    <Wallet className="w-4 h-4" />
                    <span>Eksekusi Bayar</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Payment Execution Modal */}
      {payModalItem && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Wallet className="w-5 h-5 text-emerald-400" />
                <span>Eksekusi Pembayaran Kas/Bank</span>
              </h3>
              <button
                onClick={() => setPayModalItem(null)}
                className="text-slate-400 hover:text-white text-xs cursor-pointer"
              >
                Tutup
              </button>
            </div>

            <form onSubmit={handlePaySubmit} className="space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                <div className="text-slate-400">Rekening Tujuan Penerima:</div>
                <div className="text-sm font-bold text-white">
                  {payModalItem.expenseDetail?.destinationBank} - {payModalItem.expenseDetail?.destinationAccount}
                </div>
                <div className="text-slate-300">a.n. {payModalItem.expenseDetail?.destinationHolder}</div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Pilih Rekening Sumber Dana:</label>
                <select
                  required
                  value={selectedAccountId}
                  onChange={(e) => setSelectedAccountId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:border-emerald-500 outline-none"
                >
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.bankName} - {acc.accountNumber} (Saldo: {formatRupiah(parseFloat(acc.currentBalance))})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Nominal Dibayarkan (Max: {formatRupiah(parseFloat(payModalItem.expenseDetail?.approvedAmount))}):
                </label>
                <input
                  type="number"
                  required
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(Number(e.target.value))}
                  max={parseFloat(payModalItem.expenseDetail?.approvedAmount)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:border-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Nomor Referensi Transfer / Mutasi Bank:
                </label>
                <input
                  type="text"
                  required
                  value={paymentReference}
                  onChange={(e) => setPaymentReference(e.target.value)}
                  placeholder="Contoh: BSI-TRF-20261030-8899"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:border-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Tautan File Bukti Transfer (Kwitansi / Screenshot):
                </label>
                <input
                  type="url"
                  required
                  value={proofFileUrl}
                  onChange={(e) => setProofFileUrl(e.target.value)}
                  placeholder="https://sangsakala.com/uploads/bukti-transfer-123.jpg"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:border-emerald-500 outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPayModalItem(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 cursor-pointer disabled:opacity-50"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Posting Pelunasan & Jurnal</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
