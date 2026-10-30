"use client";

import React, { useEffect, useState } from "react";
import { finApi } from "@/lib/api";
import { AccessGuard } from "@/components/AccessGuard";
import { PageHeader } from "@/components/PageHeader";
import {
  Users,
  UserPlus,
  ShieldCheck,
  KeyRound,
  CheckCircle2,
  XCircle,
  MoreVertical,
  Mail,
  Phone,
  Calendar,
  Lock,
  Loader2,
  Check,
  AlertCircle,
  Building2,
} from "lucide-react";
import { toast } from "sonner";

interface RoleItem {
  id: string;
  role: string;
  eventId?: string | null;
  eventName?: string;
}

interface UserItem {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  status: "active" | "inactive";
  isPlatformAdmin?: boolean;
  createdAt: string;
  roles: RoleItem[];
}

interface EventItem {
  id: string;
  name: string;
  slug: string;
  status: string;
}

const ALL_ROLES = [
  {
    key: "org_admin",
    label: "Admin Organisasi (org_admin)",
    desc: "Kelola master pagu anggaran, rekening kas/bank organisasi, profil lembaga, dan manajemen panitia internal.",
    badgeClass: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  },
  {
    key: "approver",
    label: "Ketua Pelaksana (approver)",
    desc: "Menyetujui, menolak, atau merevisi pengajuan dana. Anti-fraud: dilarang menyetujui pengajuan sendiri.",
    badgeClass: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  },
  {
    key: "treasurer",
    label: "Bendahara (treasurer)",
    desc: "Mencairkan pembayaran dari antrean Ready to Pay, kelola kas/bank, dan catat jurnal akuntansi.",
    badgeClass: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  },
  {
    key: "applicant",
    label: "Pengaju Dana (applicant)",
    desc: "Mengajukan kebutuhan belanja operasional, konsumsi, perlengkapan, dan honorarium wasit/panitia.",
    badgeClass: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20",
  },
  {
    key: "auditor",
    label: "Pengawas / LPJ (auditor)",
    desc: "Akses pantau Read-Only ke seluruh jurnal, mutasi bank, dan audit trail untuk kebutuhan LPJ.",
    badgeClass: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  },
];

export default function UsersPage() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal Create User
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [selectedRoles, setSelectedRoles] = useState<string[]>(["applicant"]);
  const [selectedEventId, setSelectedEventId] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);

  // Modal Reset Password
  const [resetTargetUser, setResetTargetUser] = useState<UserItem | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [resetting, setResetting] = useState(false);

  // Modal Edit Roles
  const [editRolesUser, setEditRolesUser] = useState<UserItem | null>(null);
  const [editSelectedRoles, setEditSelectedRoles] = useState<string[]>([]);
  const [editSelectedEventId, setEditSelectedEventId] = useState<string>("");
  const [updatingRoles, setUpdatingRoles] = useState(false);

  const loadData = async () => {
    try {
      const [uRes, eRes, me] = await Promise.all([
        finApi.getUsers(),
        finApi.getEvents(),
        finApi.getMe().catch(() => null),
      ]);
      if (uRes.success) setUsers(uRes.data);
      if (eRes.success) setEvents(eRes.data);
      if (me) setCurrentUser(me);
    } catch (err: any) {
      toast.error(err?.message || "Gagal memuat daftar pengguna");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedRoles.length === 0) {
      toast.warning("Wajib memilih minimal satu peran untuk akun panitia");
      return;
    }

    setSubmitting(true);
    try {
      await finApi.createUser({
        fullName,
        email,
        phone,
        password,
        roles: selectedRoles,
        eventId: selectedEventId ? selectedEventId : null,
      });

      setIsCreateModalOpen(false);
      setFullName("");
      setEmail("");
      setPhone("");
      setPassword("");
      setSelectedRoles(["applicant"]);
      setSelectedEventId("");
      loadData();
      toast.success("Akun panitia baru berhasil didaftarkan");
    } catch (err: any) {
      toast.error(err?.message || "Gagal membuat akun panitia");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTargetUser) return;
    const isTargetPlatformAdmin = Boolean(resetTargetUser.isPlatformAdmin || resetTargetUser.email === "superadmin@sangsakala.com");
    if (isTargetPlatformAdmin && !currentUser?.isPlatformAdmin) {
      toast.error("Akses Ditolak: Akun Admin Sangsakala Finansial dilindungi sistem!");
      return;
    }

    if (newPassword.length < 6) {
      toast.warning("Kata sandi baru minimal 6 karakter");
      return;
    }

    setResetting(true);
    try {
      await finApi.resetUserPassword(resetTargetUser.id, newPassword);
      setResetTargetUser(null);
      setNewPassword("");
      toast.success("Kata sandi berhasil diperbarui!");
    } catch (err: any) {
      toast.error(err?.message || "Gagal mereset kata sandi");
    } finally {
      setResetting(false);
    }
  };

  const handleUpdateRoles = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editRolesUser) return;
    const isTargetPlatformAdmin = Boolean(editRolesUser.isPlatformAdmin || editRolesUser.email === "superadmin@sangsakala.com");
    if (isTargetPlatformAdmin && !currentUser?.isPlatformAdmin) {
      toast.error("Akses Ditolak: Peran Admin Sangsakala Finansial dilindungi sistem!");
      return;
    }

    if (editSelectedRoles.length === 0) {
      toast.warning("Wajib memilih minimal satu peran");
      return;
    }

    setUpdatingRoles(true);
    try {
      await finApi.updateUserRoles(
        editRolesUser.id,
        editSelectedRoles,
        editSelectedEventId ? editSelectedEventId : null
      );
      setEditRolesUser(null);
      loadData();
      toast.success("Peran panitia berhasil diperbarui");
    } catch (err: any) {
      toast.error(err?.message || "Gagal memperbarui peran");
    } finally {
      setUpdatingRoles(false);
    }
  };

  const handleToggleStatus = async (user: UserItem) => {
    const isTargetPlatformAdmin = Boolean(user.isPlatformAdmin || user.email === "superadmin@sangsakala.com");
    if (isTargetPlatformAdmin && !currentUser?.isPlatformAdmin) {
      toast.error("Akses Ditolak: Akun Admin Sangsakala Finansial dilindungi sistem dan tidak dapat dibekukan!");
      return;
    }

    if (currentUser?.id === user.id && user.status === "active") {
      toast.warning("Dilarang menonaktifkan akun Anda sendiri");
      return;
    }

    const nextStatus = user.status === "active" ? "inactive" : "active";
    const confirmMsg =
      nextStatus === "inactive"
        ? `Nonaktifkan akun '${user.fullName}' (${user.email})? Pengguna tidak akan bisa login.`
        : `Aktifkan kembali akun '${user.fullName}' (${user.email})?`;

    if (!confirm(confirmMsg)) return;

    try {
      await finApi.toggleUserStatus(user.id, nextStatus);
      loadData();
      toast.success(`Status akun ${user.fullName} berhasil diubah menjadi ${nextStatus}`);
    } catch (err: any) {
      toast.error(err?.message || "Gagal mengubah status akun");
    }
  };

  const toggleRoleSelection = (roleKey: string, current: string[], setter: (v: string[]) => void) => {
    if (current.includes(roleKey)) {
      setter(current.filter((r) => r !== roleKey));
    } else {
      setter([...current, roleKey]);
    }
  };

  return (
    <AccessGuard allowedRoles={["org_admin"]}>
      <div className="space-y-6">
        {/* Top Header */}
        <PageHeader
          title="Manajemen Pengguna & Peran Panitia"
          description="Kelola akun panitia, hak otorisasi peran (Approver, Treasurer, Applicant, Auditor), dan cakupan event."
          icon={Users}
          allowedRoles={["org_admin"]}
          actions={
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="flex items-center gap-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold px-4 py-2.5 rounded-xl text-xs shadow-md shadow-amber-500/20 transition-all cursor-pointer shrink-0"
            >
              <UserPlus className="w-4 h-4" />
              <span>Tambah Akun Panitia</span>
            </button>
          }
        />

        {/* Overview Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Total Pengguna</div>
          <div className="text-2xl font-bold text-white mt-1">{users.length}</div>
          <div className="text-[10px] text-slate-500 mt-0.5">Personil terdaftar</div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider">Approver (Ketua)</div>
          <div className="text-2xl font-bold text-emerald-400 mt-1">
            {users.filter((u) => u.roles.some((r) => r.role === "approver")).length}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">Hak persetujuan dana</div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="text-[11px] font-semibold text-blue-400 uppercase tracking-wider">Treasurer (Bendahara)</div>
          <div className="text-2xl font-bold text-blue-400 mt-1">
            {users.filter((u) => u.roles.some((r) => r.role === "treasurer")).length}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">Hak eksekusi pembayaran</div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="text-[11px] font-semibold text-purple-400 uppercase tracking-wider">Auditor & Pemohon</div>
          <div className="text-2xl font-bold text-purple-400 mt-1">
            {users.filter((u) => u.roles.some((r) => r.role === "auditor" || r.role === "applicant")).length}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">Pemantau & pengaju</div>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="p-4 border-b border-slate-800/80 flex items-center justify-between">
          <div className="font-semibold text-sm text-white flex items-center gap-2">
            <span>Daftar Panitia & Peran Aktif</span>
            <span className="px-2 py-0.5 text-[10px] font-mono rounded-full bg-slate-800 text-slate-300">
              {users.length} akun
            </span>
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-amber-500" />
            <span className="text-xs">Memuat daftar pengguna...</span>
          </div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-xs">Belum ada akun panitia yang terdaftar.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950/60 text-slate-400 uppercase tracking-wider text-[10px] border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Nama Lengkap & Kontak</th>
                  <th className="py-3 px-4">Peran & Cakupan Event</th>
                  <th className="py-3 px-4">Status Akun</th>
                  <th className="py-3 px-4">Terdaftar</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-sans">
                {users.map((u) => {
                  const isTargetPlatformAdmin = Boolean(u.isPlatformAdmin || u.email === "superadmin@sangsakala.com");
                  const isCallerPlatformAdmin = Boolean(currentUser?.isPlatformAdmin);
                  const isSelf = currentUser?.id === u.id;
                  const canModify = isCallerPlatformAdmin || !isTargetPlatformAdmin;

                  return (
                    <tr key={u.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="font-bold text-white text-sm">{u.fullName}</div>
                          {isTargetPlatformAdmin && (
                            <span className="inline-flex items-center gap-1 text-[9px] font-mono px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20 font-bold tracking-wider">
                              <ShieldCheck className="w-3 h-3 text-rose-400" />
                              <span>PLATFORM MASTER</span>
                            </span>
                          )}
                          {isSelf && (
                            <span className="inline-flex items-center text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 font-semibold">
                              Anda
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-slate-400 text-[11px] mt-0.5">
                          <span className="flex items-center gap-1">
                            <Mail className="w-3 h-3" />
                            <span>{u.email}</span>
                          </span>
                          {u.phone && (
                            <span className="flex items-center gap-1">
                              <Phone className="w-3 h-3" />
                              <span>{u.phone}</span>
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1.5 max-w-md">
                          {u.roles && u.roles.length > 0 ? (
                            u.roles.map((r, i) => {
                              const meta = ALL_ROLES.find((m) => m.key === r.role);
                              return (
                                <div
                                  key={i}
                                  className={`inline-flex flex-col px-2 py-0.5 rounded-lg border text-[10px] font-semibold ${
                                    meta?.badgeClass || "bg-slate-800 text-slate-300 border-slate-700"
                                  }`}
                                >
                                  <span>{r.role.toUpperCase()}</span>
                                  <span className="text-[9px] opacity-75 font-normal">
                                    {r.eventName || "Seluruh Event"}
                                  </span>
                                </div>
                              );
                            })
                          ) : (
                            <span className="text-slate-500 italic text-[11px]">Belum memiliki peran</span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        {u.status === "active" ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-semibold">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Aktif</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[10px] font-semibold">
                            <XCircle className="w-3 h-3" />
                            <span>Nonaktif</span>
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-slate-500 text-[11px]">
                        {new Date(u.createdAt).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>

                      <td className="py-3 px-4 text-right">
                        {!canModify ? (
                          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950/60 border border-slate-800 text-[11px] text-slate-400">
                            <Lock className="w-3.5 h-3.5 text-amber-500/80" />
                            <span className="font-medium">Dilindungi (Sistem Induk)</span>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => {
                                setEditRolesUser(u);
                                setEditSelectedRoles(u.roles.map((r) => r.role));
                                setEditSelectedEventId(u.roles[0]?.eventId || "");
                              }}
                              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-medium transition-all cursor-pointer"
                            >
                              Kelola Peran
                            </button>
                            <button
                              onClick={() => {
                                setResetTargetUser(u);
                                setNewPassword("");
                              }}
                              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-400 text-[11px] font-medium transition-all cursor-pointer"
                              title="Reset Kata Sandi"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleToggleStatus(u)}
                              disabled={isSelf && u.status === "active"}
                              title={isSelf && u.status === "active" ? "Dilarang menonaktifkan akun sendiri" : ""}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all ${
                                isSelf && u.status === "active"
                                  ? "opacity-40 cursor-not-allowed bg-slate-800 text-slate-500"
                                  : u.status === "active"
                                  ? "bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 cursor-pointer"
                                  : "bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 cursor-pointer"
                              }`}
                            >
                              {u.status === "active" ? "Bekukan" : "Aktifkan"}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Tambah Akun Panitia */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <h2 className="text-base font-bold text-white mb-1 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-amber-500" />
              <span>Tambah Akun Panitia Baru</span>
            </h2>
            <p className="text-xs text-slate-400 mb-6">
              Daftarkan personil dan tetapkan peran fungsional dalam pengelolaan keuangan event.
            </p>

            <form onSubmit={handleCreateUser} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                    Nama Lengkap Panitia *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-white outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                    No. WhatsApp Panitia *
                  </label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="08123456789"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-white outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                    Email Pengguna (Untuk Login) *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="panitia@sangsakala.com"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-white outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                    Kata Sandi Awal *
                  </label>
                  <input
                    type="text"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-white outline-none font-mono"
                  />
                </div>
              </div>

              {/* Event Scope Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Cakupan Event Turnamen
                </label>
                <select
                  value={selectedEventId}
                  onChange={(e) => setSelectedEventId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-white outline-none"
                >
                  <option value="">🌐 Seluruh Event Organisasi (Kewenangan Global)</option>
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      🏆 {ev.name} ({ev.status.toUpperCase()})
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-slate-500 mt-1">
                  Pilih event tertentu jika peran ini hanya ditugaskan khusus pada satu kejuaraan saja.
                </p>
              </div>

              {/* Role Multi-Selection Checkboxes */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                  Penetapan Peran (Multi-Peran) *
                </label>
                <div className="space-y-2 border border-slate-800 rounded-xl p-3 bg-slate-950/40">
                  {ALL_ROLES.map((r) => {
                    const isChecked = selectedRoles.includes(r.key);
                    return (
                      <label
                        key={r.key}
                        onClick={() => toggleRoleSelection(r.key, selectedRoles, setSelectedRoles)}
                        className={`flex items-start gap-3 p-2.5 rounded-lg border cursor-pointer transition-all ${
                          isChecked
                            ? "bg-slate-800/80 border-amber-500/50 text-white"
                            : "bg-slate-900/40 border-slate-800/80 text-slate-400 hover:border-slate-700"
                        }`}
                      >
                        <div
                          className={`w-4 h-4 rounded mt-0.5 flex items-center justify-center shrink-0 border ${
                            isChecked ? "bg-amber-500 border-amber-500 text-slate-950" : "border-slate-600 bg-slate-950"
                          }`}
                        >
                          {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-xs text-white">{r.label}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">{r.desc}</div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 text-slate-950 font-bold px-4 py-2 rounded-xl text-xs shadow-md transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Daftarkan Akun</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Reset Password */}
      {resetTargetUser && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 shadow-2xl relative">
            <h2 className="text-base font-bold text-white mb-1 flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-amber-500" />
              <span>Reset Kata Sandi</span>
            </h2>
            <p className="text-xs text-slate-400 mb-4">
              Atur ulang kata sandi login untuk pengguna <strong className="text-white">{resetTargetUser.fullName}</strong> ({resetTargetUser.email}).
            </p>

            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Kata Sandi Baru *
                </label>
                <input
                  type="text"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-white outline-none font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setResetTargetUser(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={resetting}
                  className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2 rounded-xl text-xs shadow-md transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  {resetting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Simpan Kata Sandi</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Kelola Peran User */}
      {editRolesUser && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <h2 className="text-base font-bold text-white mb-1 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-amber-500" />
              <span>Kelola Peran & Cakupan Event</span>
            </h2>
            <p className="text-xs text-slate-400 mb-4">
              Perbarui hak akses peran untuk <strong className="text-white">{editRolesUser.fullName}</strong>.
            </p>

            <form onSubmit={handleUpdateRoles} className="space-y-4">
              {/* Event Scope Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Cakupan Event Turnamen
                </label>
                <select
                  value={editSelectedEventId}
                  onChange={(e) => setEditSelectedEventId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-white outline-none"
                >
                  <option value="">🌐 Seluruh Event Organisasi (Kewenangan Global)</option>
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      🏆 {ev.name} ({ev.status.toUpperCase()})
                    </option>
                  ))}
                </select>
              </div>

              {/* Role Checkboxes */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                  Daftar Peran Aktif *
                </label>
                <div className="space-y-2 border border-slate-800 rounded-xl p-3 bg-slate-950/40">
                  {ALL_ROLES.map((r) => {
                    const isChecked = editSelectedRoles.includes(r.key);
                    return (
                      <label
                        key={r.key}
                        onClick={() => toggleRoleSelection(r.key, editSelectedRoles, setEditSelectedRoles)}
                        className={`flex items-start gap-3 p-2.5 rounded-lg border cursor-pointer transition-all ${
                          isChecked
                            ? "bg-slate-800/80 border-amber-500/50 text-white"
                            : "bg-slate-900/40 border-slate-800/80 text-slate-400 hover:border-slate-700"
                        }`}
                      >
                        <div
                          className={`w-4 h-4 rounded mt-0.5 flex items-center justify-center shrink-0 border ${
                            isChecked ? "bg-amber-500 border-amber-500 text-slate-950" : "border-slate-600 bg-slate-950"
                          }`}
                        >
                          {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-xs text-white">{r.label}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">{r.desc}</div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditRolesUser(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={updatingRoles}
                  className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2 rounded-xl text-xs shadow-md transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  {updatingRoles && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Simpan Perubahan Peran</span>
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
