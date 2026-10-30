"use client";

import React, { useEffect, useState } from "react";
import { finApi } from "@/lib/api";
import { AccessGuard } from "@/components/AccessGuard";
import { PageHeader } from "@/components/PageHeader";
import {
  Landmark,
  Plus,
  Edit2,
  Wallet,
  CreditCard,
  Building,
  CheckCircle2,
  RefreshCw,
  Search,
} from "lucide-react";
import { toast } from "sonner";

interface AccountItem {
  id: string;
  accountType: "BANK" | "CASH" | "PAYMENT_GATEWAY";
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  currentBalance: string | number;
  initialBalance: string | number;
  isActive: boolean;
  eventId?: string | null;
  createdAt: string;
}

interface EventItem {
  id: string;
  name: string;
  slug: string;
  status: string;
}

const ALLOWED_ROLES = ["org_admin", "treasurer"];

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<AccountItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<AccountItem | null>(null);

  // Form states
  const [accountType, setAccountType] = useState<"BANK" | "CASH" | "PAYMENT_GATEWAY">("BANK");
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountHolder, setAccountHolder] = useState("");
  const [initialBalance, setInitialBalance] = useState("0");
  const [targetEventId, setTargetEventId] = useState<string>("");
  const [saving, setSaving] = useState(false);

  const fetchAccounts = async () => {
    setLoading(true);
    try {
      const [accRes, evRes] = await Promise.all([
        finApi.getAccounts(),
        finApi.getEvents().catch(() => ({ data: [] })),
      ]);
      setAccounts(accRes.data || []);
      setEvents(evRes.data || []);
    } catch (err: any) {
      console.error("Gagal memuat master rekening:", err);
      toast.error("Gagal memuat daftar rekening");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  const openAddModal = () => {
    setAccountType("BANK");
    setBankName("");
    setAccountNumber("");
    setAccountHolder("");
    setInitialBalance("0");
    setTargetEventId("");
    setShowAddModal(true);
  };

  const openEditModal = (acc: AccountItem) => {
    setSelectedAccount(acc);
    setAccountType(acc.accountType);
    setBankName(acc.bankName);
    setAccountNumber(acc.accountNumber);
    setAccountHolder(acc.accountHolder);
    setTargetEventId(acc.eventId || "");
    setShowEditModal(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bankName.trim() || !accountNumber.trim() || !accountHolder.trim()) {
      toast.warning("Harap lengkapi semua data wajib rekening!");
      return;
    }

    try {
      setSaving(true);
      await finApi.createAccount({
        accountType,
        bankName: bankName.trim(),
        accountNumber: accountNumber.trim(),
        accountHolder: accountHolder.trim(),
        initialBalance: parseFloat(initialBalance) || 0,
        eventId: targetEventId ? targetEventId : undefined,
      });
      setShowAddModal(false);
      await fetchAccounts();
      toast.success("Rekening baru berhasil didaftarkan");
    } catch (err: any) {
      toast.error(err?.message || "Gagal mendaftarkan rekening");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAccount) return;
    if (!bankName.trim() || !accountNumber.trim() || !accountHolder.trim()) {
      toast.warning("Harap lengkapi semua data wajib rekening!");
      return;
    }

    try {
      setSaving(true);
      await finApi.updateAccount(selectedAccount.id, {
        accountType,
        bankName: bankName.trim(),
        accountNumber: accountNumber.trim(),
        accountHolder: accountHolder.trim(),
        eventId: targetEventId ? targetEventId : null,
      });
      setShowEditModal(false);
      await fetchAccounts();
      toast.success("Data rekening berhasil diperbarui");
    } catch (err: any) {
      toast.error(err?.message || "Gagal memperbarui rekening");
    } finally {
      setSaving(false);
    }
  };

  const formatRupiah = (val: string | number) => {
    const num = typeof val === "string" ? parseFloat(val) : val;
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(num || 0);
  };

  const totalBalance = accounts.reduce((sum, a) => sum + (parseFloat(String(a.currentBalance)) || 0), 0);
  const bankAccounts = accounts.filter((a) => a.accountType === "BANK");
  const cashAccounts = accounts.filter((a) => a.accountType === "CASH");

  const filteredAccounts = accounts.filter((a) => {
    const q = searchTerm.toLowerCase();
    return (
      a.bankName.toLowerCase().includes(q) ||
      a.accountNumber.toLowerCase().includes(q) ||
      a.accountHolder.toLowerCase().includes(q)
    );
  });

  return (
    <AccessGuard allowedRoles={ALLOWED_ROLES}>
      <div className="space-y-6">
        {/* Header */}
        <PageHeader
          title="Master Rekening Kas & Bank"
          description="Kelola rekening bank resmi yayasan/panitia, kas tunai operasional, dan saldo riil terverifikasi."
          icon={Landmark}
          allowedRoles={ALLOWED_ROLES}
          actions={
            <>
              <button
                onClick={fetchAccounts}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                <span>Segarkan</span>
              </button>
              <button
                onClick={openAddModal}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 text-slate-950 hover:bg-amber-400 shadow-md shadow-amber-500/20 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Rekening / Kas</span>
              </button>
            </>
          }
        />

        {/* Summary KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Total Likuiditas Kas & Bank</div>
              <div className="text-xl font-extrabold text-white mt-1">{formatRupiah(totalBalance)}</div>
              <div className="text-[10px] text-emerald-400 mt-0.5 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                <span>Tersinkronisasi Realtime</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <Wallet className="w-5 h-5" />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Rekening Bank Resmi</div>
              <div className="text-xl font-extrabold text-sky-400 mt-1">{bankAccounts.length} Akun</div>
              <div className="text-[10px] text-slate-500 mt-0.5">BJB, BSI, Mandiri, BCA, dll.</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
              <CreditCard className="w-5 h-5" />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Kas Tunai Bendahara</div>
              <div className="text-xl font-extrabold text-emerald-400 mt-1">{cashAccounts.length} Pos Kas</div>
              <div className="text-[10px] text-slate-500 mt-0.5">Operasional Lapangan & Cash</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Building className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="flex items-center gap-3 p-3 bg-slate-900/40 border border-slate-800 rounded-2xl">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Cari berdasarkan nama bank, nomor rekening, atau nama pemilik..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        {/* Account Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {loading ? (
            <div className="col-span-2 p-12 text-center text-slate-500 text-xs">
              <div className="w-6 h-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              Memuat daftar rekening...
            </div>
          ) : filteredAccounts.length === 0 ? (
            <div className="col-span-2 p-12 text-center text-slate-500 text-xs bg-slate-900/20 rounded-2xl border border-slate-800">
              Tidak ada rekening yang ditemukan.
            </div>
          ) : (
            filteredAccounts.map((acc) => {
              const ev = events.find((e) => e.id === acc.eventId);
              return (
                <div
                  key={acc.id}
                  className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 font-bold text-xs">
                          {acc.accountType === "BANK" ? (
                            <Landmark className="w-4 h-4" />
                          ) : acc.accountType === "CASH" ? (
                            <Wallet className="w-4 h-4" />
                          ) : (
                            <CreditCard className="w-4 h-4" />
                          )}
                        </div>
                        <div>
                          <div className="font-extrabold text-sm text-white flex items-center gap-2">
                            <span>{acc.bankName}</span>
                            <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                              {acc.accountType}
                            </span>
                          </div>
                          <div className="text-xs font-mono font-semibold text-amber-400 tracking-wider mt-0.5">
                            {acc.accountNumber}
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => openEditModal(acc)}
                        className="p-1.5 rounded-lg bg-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-700 transition-all cursor-pointer"
                        title="Edit Rekening"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-800/80 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400">Atas Nama:</span>
                        <span className="font-semibold text-slate-200">{acc.accountHolder}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400">Cakupan Rekening:</span>
                        <span className="font-medium text-slate-300">
                          {ev ? (
                            <span className="text-amber-400 font-semibold">{ev.name}</span>
                          ) : (
                            <span className="text-slate-400">Kas Utama Organisasi (Global)</span>
                          )}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-slate-800 flex items-center justify-between bg-slate-950/40 -mx-5 -mb-5 p-4 rounded-b-2xl">
                    <div>
                      <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">Saldo Riil Terkini</div>
                      <div className="text-base font-black text-emerald-400">
                        {formatRupiah(acc.currentBalance)}
                      </div>
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono text-right">
                      Saldo Awal: {formatRupiah(acc.initialBalance)}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Modal Tambah Rekening */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Landmark className="w-5 h-5 text-amber-400" />
                  <h3 className="font-bold text-white text-base">Tambah Rekening / Kas</h3>
                </div>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="text-slate-400 hover:text-white text-sm"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleCreate} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Tipe Akun Kas / Bank
                  </label>
                  <select
                    value={accountType}
                    onChange={(e: any) => setAccountType(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="BANK">BANK (Rekening Bank Resmi)</option>
                    <option value="CASH">CASH (Kas Tunai Operasional)</option>
                    <option value="PAYMENT_GATEWAY">PAYMENT GATEWAY (Midtrans / Xendit)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Nama Bank / Nama Kas
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: BANK JABAR & BANTEN (BJB), BCA, Kas Lapangan"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Nomor Rekening / Kode Akun
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: 0157830880100 atau CASH-01"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-amber-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Atas Nama Pemilik Rekening
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Waluya rahmat insani Nusantara"
                    value={accountHolder}
                    onChange={(e) => setAccountHolder(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Saldo Awal (Rp)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    value={initialBalance}
                    onChange={(e) => setInitialBalance(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Peruntukan Rekening (Turnamen / Event)
                  </label>
                  <select
                    value={targetEventId}
                    onChange={(e) => setTargetEventId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="">Kas Utama Organisasi (Berlaku untuk Semua Kegiatan)</option>
                    {events.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.name} ({ev.status.toUpperCase()})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-50 cursor-pointer"
                  >
                    {saving ? "Menyimpan..." : "Simpan Rekening"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal Edit Rekening */}
        {showEditModal && selectedAccount && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Edit2 className="w-5 h-5 text-amber-400" />
                  <h3 className="font-bold text-white text-base">Edit Rekening Kas / Bank</h3>
                </div>
                <button
                  onClick={() => setShowEditModal(false)}
                  className="text-slate-400 hover:text-white text-sm"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleUpdate} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Tipe Akun Kas / Bank
                  </label>
                  <select
                    value={accountType}
                    onChange={(e: any) => setAccountType(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="BANK">BANK (Rekening Bank Resmi)</option>
                    <option value="CASH">CASH (Kas Tunai Operasional)</option>
                    <option value="PAYMENT_GATEWAY">PAYMENT GATEWAY (Midtrans / Xendit)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Nama Bank / Nama Kas
                  </label>
                  <input
                    type="text"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Nomor Rekening / Kode Akun
                  </label>
                  <input
                    type="text"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-amber-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Atas Nama Pemilik Rekening
                  </label>
                  <input
                    type="text"
                    value={accountHolder}
                    onChange={(e) => setAccountHolder(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Peruntukan Rekening (Turnamen / Event)
                  </label>
                  <select
                    value={targetEventId}
                    onChange={(e) => setTargetEventId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="">Kas Utama Organisasi (Berlaku untuk Semua Kegiatan)</option>
                    {events.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.name} ({ev.status.toUpperCase()})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowEditModal(false)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-50 cursor-pointer"
                  >
                    {saving ? "Menyimpan..." : "Simpan Perubahan"}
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
