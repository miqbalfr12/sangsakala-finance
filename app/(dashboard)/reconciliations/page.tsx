"use client";

import React, { useEffect, useState } from "react";
import { finApi } from "@/lib/api";
import { AccessGuard } from "@/components/AccessGuard";
import { PageHeader } from "@/components/PageHeader";
import {
  Scale,
  Plus,
  RefreshCw,
  Landmark,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";

interface ReconciliationItem {
  id: string;
  accountId: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  statementDate: string;
  statementBalance: string | number;
  systemBalance: string | number;
  differenceAmount: string | number;
  status: "BALANCED" | "DISCREPANCY";
  notes?: string | null;
  closedAt: string;
  closedByName?: string | null;
  createdAt: string;
}

interface AccountItem {
  id: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  currentBalance: string | number;
  accountType: string;
}

const ALLOWED_ROLES = ["org_admin", "treasurer"];

export default function ReconciliationsPage() {
  const [reconciliations, setReconciliations] = useState<ReconciliationItem[]>([]);
  const [accounts, setAccounts] = useState<AccountItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [statementDate, setStatementDate] = useState(new Date().toISOString().split("T")[0]);
  const [statementBalance, setStatementBalance] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [recRes, accRes] = await Promise.all([
        finApi.getReconciliations(),
        finApi.getAccounts(),
      ]);
      setReconciliations(recRes.data || []);
      setAccounts(accRes.data || []);
      if (accRes.data && accRes.data.length > 0 && !selectedAccountId) {
        setSelectedAccountId(accRes.data[0].id);
      }
    } catch (err: any) {
      console.error("Gagal memuat rekonsiliasi bank:", err);
      toast.error("Gagal memuat data rekonsiliasi");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const formatRupiah = (val: string | number) => {
    const num = typeof val === "string" ? parseFloat(val) : val;
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(num || 0);
  };

  const selectedAcc = accounts.find((a) => a.id === selectedAccountId);
  const systemBal = selectedAcc ? parseFloat(String(selectedAcc.currentBalance)) || 0 : 0;
  const stmtBal = parseFloat(statementBalance) || 0;
  const currentDiff = stmtBal - systemBal;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAccountId || !statementDate || statementBalance === "") {
      toast.warning("Harap lengkapi akun, tanggal cut-off, dan saldo rekening koran!");
      return;
    }

    try {
      setSubmitting(true);
      await finApi.createReconciliation({
        accountId: selectedAccountId,
        statementDate,
        statementBalance: stmtBal,
        notes: notes.trim() || undefined,
      });
      setShowModal(false);
      setStatementBalance("");
      setNotes("");
      await fetchData();
      toast.success("Rekonsiliasi bank berhasil dibukukan");
    } catch (err: any) {
      toast.error(err?.message || "Gagal membukukan rekonsiliasi");
    } finally {
      setSubmitting(false);
    }
  };

  const balancedCount = reconciliations.filter((r) => r.status === "BALANCED").length;
  const discrepancyCount = reconciliations.filter((r) => r.status === "DISCREPANCY").length;

  return (
    <AccessGuard allowedRoles={ALLOWED_ROLES}>
      <div className="space-y-6">
        {/* Header */}
        <PageHeader
          title="Rekonsiliasi Bank & Kas"
          description="Pencocokan berkala antara saldo rekening koran riil bank dengan saldo buku jurnal sistem Sangsakala."
          icon={Scale}
          allowedRoles={ALLOWED_ROLES}
          actions={
            <>
              <button
                onClick={fetchData}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                <span>Segarkan</span>
              </button>
              <button
                onClick={() => setShowModal(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 text-slate-950 hover:bg-amber-400 shadow-md shadow-amber-500/20 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Rekonsiliasi Baru</span>
              </button>
            </>
          }
        />

        {/* Summary KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Total Audit Rekonsiliasi</div>
              <div className="text-xl font-extrabold text-white mt-1">{reconciliations.length} Rekonsiliasi</div>
              <div className="text-[10px] text-slate-500 mt-0.5">Seluruh Riwayat Cut-Off</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <Scale className="w-5 h-5" />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Status Seimbang (Balanced)</div>
              <div className="text-xl font-extrabold text-emerald-400 mt-1">{balancedCount} Sesuai</div>
              <div className="text-[10px] text-emerald-400 mt-0.5 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                <span>Selisih Rp 0 (Valid)</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Ada Selisih (Discrepancy)</div>
              <div className="text-xl font-extrabold text-rose-400 mt-1">{discrepancyCount} Selisih</div>
              <div className="text-[10px] text-rose-400 mt-0.5 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" />
                <span>Perlu Investigasi Kas</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="rounded-2xl bg-slate-900/60 border border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/80 text-[10px] uppercase font-mono tracking-wider text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Tanggal Cut-Off</th>
                  <th className="py-3 px-4">Rekening Kas / Bank</th>
                  <th className="py-3 px-4 text-right">Saldo Rekening Koran</th>
                  <th className="py-3 px-4 text-right">Saldo Sistem</th>
                  <th className="py-3 px-4 text-right">Selisih</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4">Petugas / Ditutup</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-500">
                      <div className="w-6 h-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                      Memuat riwayat rekonsiliasi...
                    </td>
                  </tr>
                ) : reconciliations.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-500">
                      Belum ada riwayat rekonsiliasi bank yang dibukukan.
                    </td>
                  </tr>
                ) : (
                  reconciliations.map((item) => {
                    const diff = parseFloat(String(item.differenceAmount)) || 0;
                    const isBalanced = item.status === "BALANCED";

                    return (
                      <tr key={item.id} className="hover:bg-slate-800/30 transition-all">
                        <td className="py-3 px-4 font-mono text-slate-300 font-semibold whitespace-nowrap">
                          {item.statementDate}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-white flex items-center gap-1.5">
                            <Landmark className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                            <span>{item.bankName}</span>
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                            {item.accountNumber} ({item.accountHolder})
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-sky-400 whitespace-nowrap">
                          {formatRupiah(item.statementBalance)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-slate-200 whitespace-nowrap">
                          {formatRupiah(item.systemBalance)}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-mono font-bold whitespace-nowrap ${
                            isBalanced ? "text-emerald-400" : "text-rose-400"
                          }`}
                        >
                          {diff > 0 ? `+${formatRupiah(diff)}` : formatRupiah(diff)}
                        </td>
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full font-bold border ${
                              isBalanced
                                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                                : "bg-rose-500/10 text-rose-400 border-rose-500/20"
                            }`}
                          >
                            {isBalanced ? (
                              <>
                                <CheckCircle2 className="w-3 h-3" />
                                <span>BALANCED</span>
                              </>
                            ) : (
                              <>
                                <AlertTriangle className="w-3 h-3" />
                                <span>DISCREPANCY</span>
                              </>
                            )}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="text-slate-300 font-semibold">{item.closedByName || "Auditor / Bendahara"}</div>
                          <div className="text-[10px] text-slate-500 font-mono">
                            {new Date(item.closedAt).toLocaleDateString("id-ID")}
                          </div>
                          {item.notes && (
                            <div className="text-[10px] text-slate-400 italic mt-0.5 max-w-xs truncate" title={item.notes}>
                              &ldquo;{item.notes}&rdquo;
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal Rekonsiliasi Baru */}
        {showModal && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Scale className="w-5 h-5 text-amber-400" />
                  <h3 className="font-bold text-white text-base">Buat Rekonsiliasi Bank</h3>
                </div>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-slate-400 hover:text-white text-sm"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleCreate} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Pilih Akun Bank / Kas
                  </label>
                  <select
                    value={selectedAccountId}
                    onChange={(e) => setSelectedAccountId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                    required
                  >
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.bankName} - {acc.accountNumber} ({formatRupiah(acc.currentBalance)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Saldo Terbuku di Sistem</div>
                    <div className="text-sm font-extrabold text-emerald-400 mt-0.5">{formatRupiah(systemBal)}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Status Akun</div>
                    <div className="text-[11px] font-semibold text-slate-300 mt-0.5">{selectedAcc?.accountType}</div>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Tanggal Cut-Off Rekening Koran
                  </label>
                  <input
                    type="date"
                    value={statementDate}
                    onChange={(e) => setStatementDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-amber-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Saldo Akhir di Rekening Koran (Rp)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    placeholder="Masukkan saldo yang tertera di e-statement/mutasi bank"
                    value={statementBalance}
                    onChange={(e) => setStatementBalance(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono font-bold focus:outline-none focus:border-amber-500"
                    required
                  />
                </div>

                {statementBalance !== "" && (
                  <div
                    className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                      Math.abs(currentDiff) < 0.01
                        ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-300"
                        : "bg-rose-500/10 border-rose-500/20 text-rose-300"
                    }`}
                  >
                    <span className="font-semibold">
                      {Math.abs(currentDiff) < 0.01 ? "Status Cocok (Sempurna)" : "Terdapat Selisih:"}
                    </span>
                    <span className="font-mono font-bold">
                      {currentDiff > 0 ? `+${formatRupiah(currentDiff)}` : formatRupiah(currentDiff)}
                    </span>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Catatan / Keterangan Rekonsiliasi
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Misal: Mutasi rekening koran BJB akhir bulan telah sesuai dengan seluruh transaksi pencairan panitia."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500 resize-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? "Membukukan..." : "Simpan Rekonsiliasi"}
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
