"use client";

import React, { useEffect, useState, useMemo } from "react";
import { finApi } from "@/lib/api";
import { AccessGuard } from "@/components/AccessGuard";
import { PageHeader } from "@/components/PageHeader";
import {
  ArrowDownLeft,
  Plus,
  CheckCircle2,
  Building,
  Loader2,
  RefreshCw,
  Search,
  Ticket,
  HandCoins,
  Wallet,
  Calendar,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";

interface IncomeItem {
  transaction: {
    id: string;
    transactionNumber: string;
    transactionType: string;
    sourceType: "REGISTRATION" | "SPONSOR" | "DONATION" | "MERCHANDISE" | "OPERATIONAL";
    amount: string;
    transactionDate: string;
    status: string;
    paymentMethod: string;
    paymentReference?: string | null;
    notes?: string | null;
    eventId?: string | null;
  };
  account?: {
    id: string;
    bankName: string;
    accountNumber: string;
    accountHolder: string;
  } | null;
  event?: {
    id: string;
    name: string;
  } | null;
}

export default function IncomePage() {
  const [incomes, setIncomes] = useState<IncomeItem[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSource, setSelectedSource] = useState<string>("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  // Form State for Manual Income
  const [accountId, setAccountId] = useState("");
  const [amount, setAmount] = useState<number>(0);
  const [sourceType, setSourceType] = useState<"SPONSOR" | "DONATION" | "MERCHANDISE" | "REGISTRATION">("SPONSOR");
  const [notes, setNotes] = useState("");
  const [paymentReference, setPaymentReference] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [incRes, accRes] = await Promise.all([finApi.getIncome(), finApi.getAccounts()]);
      setIncomes(incRes.data || []);
      const accs = accRes.data || [];
      setAccounts(accs);
      if (accs.length > 0 && !accountId) {
        setAccountId(accs[0].id);
      }
    } catch (err: any) {
      console.error("Gagal memuat data pemasukan:", err);
      toast.error("Gagal memuat data pemasukan");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Handle Sync from Participants & Payment Transactions
  const handleSyncRegistrations = async () => {
    setSyncing(true);
    try {
      const res = await finApi.syncRegistrations();
      if (res.success) {
        const { syncedCount, totalSyncedAmount, alreadySyncedCount } = res.data;
        if (syncedCount > 0) {
          toast.success(
            `Sinkronisasi sukses! ${syncedCount} transaksi berhasil dibukukan (+Rp ${totalSyncedAmount.toLocaleString("id-ID")}).`
          );
        } else {
          toast.info(
            `Semua pembayaran pendaftaran (${alreadySyncedCount} transaksi) sudah sinkron dan tercatat di buku kas.`
          );
        }
        await loadData();
      } else {
        toast.error(res.message || "Gagal menyinkronkan data pendaftaran");
      }
    } catch (err: any) {
      console.error("Sync error:", err);
      toast.error(err?.message || "Terjadi kesalahan saat sinkronisasi");
    } finally {
      setSyncing(false);
    }
  };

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
      await loadData();
      toast.success("Pemasukan dana berhasil dibukukan dan jurnal kas terposting!");
    } catch (err: any) {
      toast.error(err?.message || "Gagal mencatat pemasukan");
    } finally {
      setSubmitting(false);
    }
  };

  const formatRupiah = (val: number) => "Rp " + (val || 0).toLocaleString("id-ID");

  // Summary Metrics
  const summaryMetrics = useMemo(() => {
    let totalAll = 0;
    let totalRegistration = 0;
    let countRegistration = 0;
    let totalOther = 0;
    let countOther = 0;

    for (const item of incomes) {
      const amt = parseFloat(item.transaction.amount) || 0;
      totalAll += amt;
      if (item.transaction.sourceType === "REGISTRATION") {
        totalRegistration += amt;
        countRegistration++;
      } else {
        totalOther += amt;
        countOther++;
      }
    }

    return {
      totalAll,
      totalRegistration,
      countRegistration,
      totalOther,
      countOther,
    };
  }, [incomes]);

  // Filtered & Paginated List
  const filteredIncomes = useMemo(() => {
    return incomes.filter((item) => {
      // Source filter
      if (selectedSource !== "ALL" && item.transaction.sourceType !== selectedSource) {
        return false;
      }
      // Search term
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        const txNum = (item.transaction.transactionNumber || "").toLowerCase();
        const notes = (item.transaction.notes || "").toLowerCase();
        const ref = (item.transaction.paymentReference || "").toLowerCase();
        const evName = (item.event?.name || "").toLowerCase();
        return txNum.includes(term) || notes.includes(term) || ref.includes(term) || evName.includes(term);
      }
      return true;
    });
  }, [incomes, selectedSource, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filteredIncomes.length / itemsPerPage));
  const paginatedIncomes = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredIncomes.slice(start, start + itemsPerPage);
  }, [filteredIncomes, currentPage, itemsPerPage]);

  const getSourceBadge = (source: string) => {
    switch (source) {
      case "REGISTRATION":
        return "bg-blue-500/10 text-blue-400 border-blue-500/20";
      case "SPONSOR":
        return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
      case "DONATION":
        return "bg-purple-500/10 text-purple-400 border-purple-500/20";
      case "MERCHANDISE":
        return "bg-amber-500/10 text-amber-400 border-amber-500/20";
      default:
        return "bg-slate-500/10 text-slate-400 border-slate-500/20";
    }
  };

  return (
    <AccessGuard allowedRoles={["org_admin", "treasurer", "auditor"]}>
      <div className="space-y-6">
        <PageHeader
          title="Penerimaan & Pemasukan Dana"
          description="Arus uang masuk dari tiket pendaftaran atlet turnamen, sponsorship, donasi yayasan, dan penjualan."
          icon={ArrowDownLeft}
          allowedRoles={["org_admin", "treasurer", "auditor"]}
          actions={
            <div className="flex items-center gap-2">
              <button
                onClick={handleSyncRegistrations}
                disabled={syncing}
                title="Tarik & sinkronkan data pembayaran registrasi peserta yang belum masuk ke pembukuan"
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 border border-slate-700 cursor-pointer disabled:opacity-50 transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin text-emerald-400" : ""}`} />
                <span>{syncing ? "Menyinkronkan..." : "Sinkronkan Registrasi"}</span>
              </button>
              <button
                onClick={() => setIsModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-500/10 cursor-pointer transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Catat Pemasukan Manual</span>
              </button>
            </div>
          }
        />

        {/* 4 Summary Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[11px] font-semibold uppercase tracking-wider">Total Pemasukan</span>
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div className="text-xl font-black text-white">{formatRupiah(summaryMetrics.totalAll)}</div>
            <div className="text-[11px] text-slate-500 font-medium">
              {incomes.length} transaksi penerimaan tercatat
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[11px] font-semibold uppercase tracking-wider">Tiket Pendaftaran</span>
              <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center">
                <Ticket className="w-4 h-4" />
              </div>
            </div>
            <div className="text-xl font-black text-blue-400">
              {formatRupiah(summaryMetrics.totalRegistration)}
            </div>
            <div className="text-[11px] text-slate-500 font-medium">
              {summaryMetrics.countRegistration} order peserta turnamen
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[11px] font-semibold uppercase tracking-wider">Sponsor & Donasi</span>
              <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center">
                <HandCoins className="w-4 h-4" />
              </div>
            </div>
            <div className="text-xl font-black text-purple-400">
              {formatRupiah(summaryMetrics.totalOther)}
            </div>
            <div className="text-[11px] text-slate-500 font-medium">
              {summaryMetrics.countOther} transaksi non-registrasi
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[11px] font-semibold uppercase tracking-wider">Rekening Penampung</span>
              <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
                <Wallet className="w-4 h-4" />
              </div>
            </div>
            <div className="text-sm font-bold text-white truncate">
              {accounts[0]?.bankName || "Rekening Kas"}
            </div>
            <div className="text-[11px] text-slate-400 font-medium truncate">
              Saldo: {formatRupiah(parseFloat(accounts[0]?.currentBalance || 0))}
            </div>
          </div>
        </div>

        {/* Toolbar: Search & Filter Tabs */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 rounded-2xl bg-slate-900/40 border border-slate-800">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari transaksi, pembayar, nomor invoice/order, atau nama turnamen..."
              className="w-full bg-slate-950 border border-slate-800/80 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-emerald-500/50 transition-colors"
            />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 text-xs">
            {[
              { id: "ALL", label: "Semua" },
              { id: "REGISTRATION", label: "Tiket Registrasi" },
              { id: "SPONSOR", label: "Sponsorship" },
              { id: "DONATION", label: "Donasi" },
              { id: "MERCHANDISE", label: "Merchandise" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setSelectedSource(tab.id);
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition-colors cursor-pointer text-xs ${
                  selectedSource === tab.id
                    ? "bg-slate-800 text-emerald-400 border border-emerald-500/30"
                    : "text-slate-400 hover:text-white hover:bg-slate-800/50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Transaction List */}
        {loading ? (
          <div className="py-20 text-center text-slate-500 text-xs flex flex-col items-center gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
            <span>Memuat riwayat pemasukan dana...</span>
          </div>
        ) : filteredIncomes.length === 0 ? (
          <div className="p-12 text-center rounded-2xl bg-slate-900/40 border border-slate-800/80 space-y-3">
            <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center mx-auto text-slate-500">
              <ArrowDownLeft className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-slate-300">Belum ada riwayat pemasukan dana.</p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Jika peserta telah membayar tiket pendaftaran turnamen, klik tombol{" "}
              <strong className="text-slate-300">"Sinkronkan Registrasi"</strong> di atas untuk menarik transaksi
              otomatis ke pembukuan.
            </p>
            <div className="pt-2">
              <button
                onClick={handleSyncRegistrations}
                disabled={syncing}
                className="px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
                <span>{syncing ? "Menyinkronkan..." : "Sinkronkan Sekarang"}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {paginatedIncomes.map((item) => (
              <div
                key={item.transaction.id}
                className="p-4 rounded-xl bg-slate-900/80 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-300 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                      {item.transaction.transactionNumber}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getSourceBadge(
                        item.transaction.sourceType
                      )}`}
                    >
                      {item.transaction.sourceType}
                    </span>
                    <span className="text-[10px] text-slate-400 font-semibold uppercase bg-slate-800/60 px-2 py-0.5 rounded">
                      Via {item.transaction.paymentMethod}
                    </span>
                    {item.event?.name && (
                      <span className="text-[10px] text-amber-400/90 font-medium bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20 truncate max-w-[200px]">
                        {item.event.name}
                      </span>
                    )}
                  </div>

                  <div className="text-xs font-semibold text-white truncate">{item.transaction.notes}</div>

                  <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>
                      Rekening:{" "}
                      <strong className="text-slate-300">
                        {item.account?.bankName || "Kas Bank"} - {item.account?.accountNumber || "-"}
                      </strong>
                    </span>
                    {item.transaction.paymentReference && (
                      <span>
                        Ref / Order:{" "}
                        <strong className="text-slate-300 font-mono">{item.transaction.paymentReference}</strong>
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-left sm:text-right shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-800">
                  <div className="text-base font-black text-emerald-400">
                    +{formatRupiah(parseFloat(item.transaction.amount))}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 flex items-center sm:justify-end gap-1">
                    <Calendar className="w-3 h-3" />
                    <span>
                      {new Date(item.transaction.transactionDate).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                </div>
              </div>
            ))}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="pt-4 flex items-center justify-between text-xs text-slate-400 border-t border-slate-800/80">
                <div>
                  Menampilkan {(currentPage - 1) * itemsPerPage + 1} -{" "}
                  {Math.min(currentPage * itemsPerPage, filteredIncomes.length)} dari {filteredIncomes.length} transaksi
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 disabled:opacity-40 hover:bg-slate-800 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="px-3 py-1 font-semibold text-white">
                    Halaman {currentPage} dari {totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 disabled:opacity-40 hover:bg-slate-800 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Modal Pemasukan Manual */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <h3 className="text-base font-bold text-white">Catat Pemasukan Dana Manual</h3>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="text-slate-400 hover:text-white text-xs cursor-pointer"
                >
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
                    <label className="block text-slate-300 font-semibold mb-1">Sumber Penerimaan:</label>
                    <select
                      value={sourceType}
                      onChange={(e: any) => setSourceType(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:border-emerald-500 outline-none"
                    >
                      <option value="SPONSOR">Sponsorship</option>
                      <option value="DONATION">Donasi / Bantuan Yayasan</option>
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
                    placeholder="Contoh: Bantuan dana sponsor operasional dari Bank BJB Cabang Garut..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:border-emerald-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Nomor Referensi Mutasi / Bukti:</label>
                  <input
                    type="text"
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                    placeholder="Contoh: BJB-CR-99211"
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
