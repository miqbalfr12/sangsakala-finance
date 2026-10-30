"use client";

import React, { useEffect, useState } from "react";
import { finApi, getStoredUser, FinUser } from "@/lib/api";
import { AccessGuard } from "@/components/AccessGuard";
import { PageHeader } from "@/components/PageHeader";
import {
  Globe,
  Plus,
  RefreshCw,
  Building2,
  Award,
  Layers,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Mail,
  Phone,
  MapPin,
  User,
  Link as LinkIcon,
  Trash2,
  Calendar,
  Lock,
} from "lucide-react";
import { toast } from "sonner";

interface LinkedEvent {
  id: string;
  name: string;
  slug: string;
  status: string;
  role: string;
}

interface OrgItem {
  id: string;
  code: string;
  name: string;
  legalName?: string | null;
  address?: string | null;
  contactPerson?: string | null;
  phone?: string | null;
  email?: string | null;
  status: string;
  linkedEvents: LinkedEvent[];
  accountCount: number;
  createdAt: string;
}

interface AllEventItem {
  id: string;
  name: string;
  slug: string;
  status: string;
}

const ALLOWED_ROLES = ["platform_admin"];

export default function OrganizationsManagementPage() {
  const [user, setUser] = useState<FinUser | null>(null);
  const [organizations, setOrganizations] = useState<OrgItem[]>([]);
  const [allEvents, setAllEvents] = useState<AllEventItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal Tambah Organisasi
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCode, setNewCode] = useState("");
  const [newName, setNewName] = useState("");
  const [newLegalName, setNewLegalName] = useState("");
  const [newAddress, setNewAddress] = useState("");
  const [newContactPerson, setNewContactPerson] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [creating, setCreating] = useState(false);

  // Modal Atur Kepemilikan Event
  const [showEventModal, setShowEventModal] = useState(false);
  const [selectedOrg, setSelectedOrg] = useState<OrgItem | null>(null);
  const [assigning, setAssigning] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [u, orgRes, evRes] = await Promise.all([
        finApi.getMe(),
        finApi.getAllOrganizations(),
        finApi.getEvents().catch(() => ({ data: [] })),
      ]);
      setUser(u);
      setOrganizations(orgRes.data || []);
      setAllEvents(evRes.data || []);
    } catch (err: any) {
      console.error("Gagal memuat katalog organisasi:", err);
      toast.error("Gagal memuat katalog organisasi");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode.trim() || !newName.trim()) {
      toast.warning("Kode dan nama organisasi wajib diisi!");
      return;
    }

    try {
      setCreating(true);
      await finApi.createOrganization({
        code: newCode.toUpperCase().trim(),
        name: newName.trim(),
        legalName: newLegalName.trim() || undefined,
        address: newAddress.trim() || undefined,
        contactPerson: newContactPerson.trim() || undefined,
        phone: newPhone.trim() || undefined,
        email: newEmail.trim() || undefined,
      });

      setShowAddModal(false);
      setNewCode("");
      setNewName("");
      setNewLegalName("");
      setNewAddress("");
      setNewContactPerson("");
      setNewPhone("");
      setNewEmail("");
      await fetchData();
      toast.success("Organisasi baru berhasil didaftarkan beserta kas operasional otomatis.");
    } catch (err: any) {
      toast.error(err?.message || "Gagal mendaftarkan organisasi");
    } finally {
      setCreating(false);
    }
  };

  const openEventModal = (org: OrgItem) => {
    setSelectedOrg(org);
    setShowEventModal(true);
  };

  const handleToggleEvent = async (eventId: string, isCurrentlyLinked: boolean) => {
    if (!selectedOrg) return;
    try {
      setAssigning(true);
      if (isCurrentlyLinked) {
        await finApi.unassignEventFromOrganization(selectedOrg.id, eventId);
        toast.success("Turnamen berhasil dilepas dari organisasi");
      } else {
        await finApi.assignEventToOrganization(selectedOrg.id, eventId, "host");
        toast.success("Turnamen berhasil ditautkan ke organisasi");
      }

      // Refresh list
      const orgRes = await finApi.getAllOrganizations();
      setOrganizations(orgRes.data || []);
      const updated = orgRes.data.find((o: any) => o.id === selectedOrg.id);
      if (updated) setSelectedOrg(updated);
    } catch (err: any) {
      toast.error(err?.message || "Gagal mengatur kepemilikan turnamen");
    } finally {
      setAssigning(false);
    }
  };

  const handleSwitchToOrg = async (targetOrgId: string) => {
    try {
      await finApi.switchContext(undefined, targetOrgId);
      toast.success("Beralih ke konsol organisasi...");
      window.location.href = "/";
    } catch (err: any) {
      toast.error(err?.message || "Gagal beralih organisasi");
    }
  };

  const totalEventsLinked = organizations.reduce((acc, o) => acc + (o.linkedEvents?.length || 0), 0);

  return (
    <AccessGuard requirePlatformAdmin allowedRoles={ALLOWED_ROLES}>
      <div className="space-y-6">
        {/* Header */}
        <PageHeader
          title="Katalog Multi-Organisasi & Kepemilikan Turnamen"
          description="Pusat kendali entitas yayasan/pengda, pendaftaran tenant baru, dan penentuan turnamen yang dipegang oleh masing-masing organisasi."
          icon={Globe}
          allowedRoles={["platform_admin"]}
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
                onClick={() => setShowAddModal(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 text-slate-950 hover:bg-amber-400 shadow-md shadow-amber-500/20 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Organisasi Baru</span>
              </button>
            </>
          }
        />

        {/* Summary KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Entitas Organisasi Terdaftar</div>
              <div className="text-xl font-extrabold text-white mt-1">{organizations.length} Lembaga</div>
              <div className="text-[10px] text-emerald-400 mt-0.5 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                <span>Multi-Tenant Aktif</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <Building2 className="w-5 h-5" />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Turnamen Terdistribusi</div>
              <div className="text-xl font-extrabold text-sky-400 mt-1">{totalEventsLinked} Afiliasi</div>
              <div className="text-[10px] text-slate-500 mt-0.5">IHC, Selekcab, Sirkuit, dll.</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
              <Layers className="w-5 h-5" />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Tingkat Hak Akses</div>
              <div className="text-xl font-extrabold text-purple-400 mt-1">Platform Super Admin</div>
              <div className="text-[10px] text-slate-500 mt-0.5">Kendali Master Multi-Organisasi</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Organizations Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {loading ? (
            <div className="col-span-2 p-12 text-center text-slate-500 text-xs">
              <div className="w-6 h-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              Memuat katalog organisasi...
            </div>
          ) : organizations.length === 0 ? (
            <div className="col-span-2 p-12 text-center text-slate-500 text-xs bg-slate-900/20 rounded-2xl border border-slate-800">
              Belum ada organisasi yang terdaftar.
            </div>
          ) : (
            organizations.map((org) => {
              const isCurrentActive = user?.organization?.id === org.id;

              return (
                <div
                  key={org.id}
                  className={`p-6 rounded-2xl border transition-all flex flex-col justify-between ${
                    isCurrentActive
                      ? "bg-slate-900/90 border-amber-500/50 shadow-lg shadow-amber-500/5"
                      : "bg-slate-900/60 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  <div className="space-y-4">
                    {/* Top Row */}
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-base text-white">{org.name}</span>
                          <span className="text-[9px] font-mono uppercase px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/30 font-bold">
                            {org.code}
                          </span>
                        </div>
                        {org.legalName && (
                          <div className="text-xs font-semibold text-slate-300 flex items-center gap-1.5 mt-1">
                            <Award className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                            <span>{org.legalName}</span>
                          </div>
                        )}
                      </div>

                      {isCurrentActive ? (
                        <span className="text-[10px] font-mono px-2 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold uppercase shrink-0">
                          Sedang Aktif
                        </span>
                      ) : (
                        <button
                          onClick={() => handleSwitchToOrg(org.id)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-slate-300 transition-all cursor-pointer shrink-0"
                          title="Buka konsol organisasi ini"
                        >
                          <span>Buka Konsol</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    {/* Metadata Details */}
                    <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-400 pt-2 border-t border-slate-800/80">
                      <div className="flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span className="truncate">{org.contactPerson || "Tanpa PIC"}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span className="truncate font-mono">{org.phone || "-"}</span>
                      </div>
                      <div className="flex items-center gap-1.5 col-span-2">
                        <Mail className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span className="truncate font-mono">{org.email || "-"}</span>
                      </div>
                    </div>

                    {/* Linked Events Box */}
                    <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-sky-400" />
                          <span>Turnamen Dikelola ({org.linkedEvents?.length || 0})</span>
                        </div>
                        <button
                          onClick={() => openEventModal(org)}
                          className="text-[10px] text-amber-400 hover:text-amber-300 font-bold underline cursor-pointer"
                        >
                          Atur Kepemilikan Event
                        </button>
                      </div>

                      {org.linkedEvents && org.linkedEvents.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {org.linkedEvents.map((ev) => (
                            <span
                              key={ev.id}
                              className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-300 border border-sky-500/20 font-semibold"
                            >
                              {ev.name}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <div className="text-[11px] text-slate-500 italic py-1">
                          Belum ada turnamen yang ditautkan ke organisasi ini.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="mt-5 pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-500">
                    <span className="font-mono text-[10px]">
                      {org.accountCount} Rekening Kas / Bank
                    </span>
                    <span className="font-mono text-[10px]">
                      Terdaftar: {new Date(org.createdAt).toLocaleDateString("id-ID")}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Modal Tambah Organisasi Baru */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-amber-400" />
                  <h3 className="font-bold text-white text-base">Daftarkan Organisasi / Lembaga Baru</h3>
                </div>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="text-slate-400 hover:text-white text-sm"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleCreateOrg} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                      Kode Singkatan Unik *
                    </label>
                    <input
                      type="text"
                      placeholder="Contoh: FESPATI-JABAR"
                      value={newCode}
                      onChange={(e) => setNewCode(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono uppercase focus:outline-none focus:border-amber-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                      Nama Platform / Lembaga *
                    </label>
                    <input
                      type="text"
                      placeholder="Contoh: Pengda FESPATI Jawa Barat"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Nama Badan Hukum Resmi (Legal Entity)
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Yayasan / Perkumpulan Panahan Tradisional Jawa Barat"
                    value={newLegalName}
                    onChange={(e) => setNewLegalName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    Nama resmi terdaftar untuk rekening bank, akta notaris, dan LPJ.
                  </span>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Alamat Sekretariat
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Alamat kantor..."
                    value={newAddress}
                    onChange={(e) => setNewAddress(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500 resize-none"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                      PIC
                    </label>
                    <input
                      type="text"
                      placeholder="Nama PIC"
                      value={newContactPerson}
                      onChange={(e) => setNewContactPerson(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                      WhatsApp
                    </label>
                    <input
                      type="text"
                      placeholder="08xxxxxxxxxx"
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      placeholder="info@lembaga.id"
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-400 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>
                    Sistem otomatis menginisialisasi buku kas tunai (CASH-01) dan memberikan hak akses Super Admin untuk organisasi baru ini.
                  </span>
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
                    disabled={creating}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-50 cursor-pointer"
                  >
                    {creating ? "Mendaftarkan..." : "Daftarkan Organisasi"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal Atur Kepemilikan Event */}
        {showEventModal && selectedOrg && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Layers className="w-5 h-5 text-sky-400" />
                    <h3 className="font-bold text-white text-base">Atur Kepemilikan Turnamen</h3>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Organisasi: <strong className="text-amber-400">{selectedOrg.name}</strong> ({selectedOrg.code})
                  </p>
                </div>
                <button
                  onClick={() => setShowEventModal(false)}
                  className="text-slate-400 hover:text-white text-sm"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-3">
                <p className="text-xs text-slate-300">
                  Pilih turnamen mana saja yang diselenggarakan dan dikelola pembukuan keuangannya oleh organisasi ini:
                </p>

                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {allEvents.map((ev) => {
                    const isLinked = selectedOrg.linkedEvents?.some((le) => le.id === ev.id);

                    return (
                      <div
                        key={ev.id}
                        className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-all ${
                          isLinked
                            ? "bg-sky-500/10 border-sky-500/30 text-white"
                            : "bg-slate-950 border-slate-800 text-slate-400"
                        }`}
                      >
                        <div>
                          <div className="font-semibold text-xs text-white">{ev.name}</div>
                          <div className="text-[10px] font-mono text-slate-500">{ev.slug}</div>
                        </div>

                        <button
                          type="button"
                          disabled={assigning}
                          onClick={() => handleToggleEvent(ev.id, isLinked)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            isLinked
                              ? "bg-rose-500/20 text-rose-300 hover:bg-rose-500 hover:text-white"
                              : "bg-amber-500 text-slate-950 hover:bg-amber-400"
                          }`}
                        >
                          {isLinked ? "Lepas Tautan" : "+ Tautkan Event"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowEventModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer"
                >
                  Selesai
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AccessGuard>
  );
}
