"use client";

import React, { useEffect, useState } from "react";
import { finApi } from "@/lib/api";
import { AccessGuard } from "@/components/AccessGuard";
import { PageHeader } from "@/components/PageHeader";
import {
  Building2,
  ShieldCheck,
  Save,
  RefreshCw,
  Mail,
  Phone,
  MapPin,
  User,
  Layers,
  Award,
} from "lucide-react";
import { toast } from "sonner";

const ALLOWED_ROLES = ["org_admin"];

export default function OrganizationPage() {
  const [org, setOrg] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form states
  const [name, setName] = useState("");
  const [legalName, setLegalName] = useState("");
  const [address, setAddress] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  const fetchOrgData = async () => {
    setLoading(true);
    try {
      const res = await finApi.getCurrentOrganization();
      if (res.data) {
        setOrg(res.data);
        setName(res.data.name || "");
        setLegalName(res.data.legalName || "");
        setAddress(res.data.address || "");
        setContactPerson(res.data.contactPerson || "");
        setPhone(res.data.phone || "");
        setEmail(res.data.email || "");
        setEvents(res.data.linkedEvents || []);
      }
    } catch (err: any) {
      console.error("Gagal memuat profil organisasi:", err);
      toast.error("Gagal memuat profil organisasi");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrgData();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.warning("Nama organisasi wajib diisi!");
      return;
    }

    try {
      setSaving(true);
      await finApi.updateOrganization({
        name: name.trim(),
        legalName: legalName.trim() || null,
        address: address.trim() || null,
        contactPerson: contactPerson.trim() || null,
        phone: phone.trim() || null,
        email: email.trim() || null,
      });
      toast.success("Profil organisasi berhasil diperbarui");
      await fetchOrgData();
    } catch (err: any) {
      toast.error(err?.message || "Gagal memperbarui profil organisasi");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AccessGuard allowedRoles={ALLOWED_ROLES}>
      <div className="space-y-6 max-w-4xl mx-auto">
        {/* Header */}
        <PageHeader
          title="Profil & Entitas Organisasi"
          description="Informasi legalitas, badan hukum, kontak penanggung jawab, dan afiliasi event turnamen."
          icon={Building2}
          allowedRoles={ALLOWED_ROLES}
          actions={
            <button
              onClick={fetchOrgData}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Segarkan</span>
            </button>
          }
        />

        {loading ? (
          <div className="p-12 text-center text-slate-500 text-xs">
            <div className="w-6 h-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            Memuat data organisasi...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Main Form */}
            <div className="md:col-span-2 space-y-6">
              <form onSubmit={handleSave} className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-5">
                <div className="border-b border-slate-800 pb-3 flex items-center justify-between">
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400">
                    Data Identitas Lembaga
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold uppercase">
                    {org?.status || "ACTIVE"}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                      Kode Singkatan Organisasi
                    </label>
                    <input
                      type="text"
                      value={org?.code || ""}
                      disabled
                      className="w-full bg-slate-950/60 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-400 font-mono cursor-not-allowed"
                    />
                    <span className="text-[10px] text-slate-600">Kode unik sistem tidak dapat diubah</span>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                      Nama Organisasi / Platform
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Contoh: Sangsakala Archery System"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Nama Badan Hukum / Yayasan (Legal Entity)
                  </label>
                  <div className="relative">
                    <Award className="w-4 h-4 text-amber-500 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={legalName}
                      onChange={(e) => setLegalName(e.target.value)}
                      placeholder="Contoh: Waluya Rahmat Insani Nusantara"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white font-semibold focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    Nama resmi yang tertera pada rekening bank, akta notaris, dan dokumen LPJ keuangan.
                  </span>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Alamat Kantor Sekretariat
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                    <textarea
                      rows={3}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Alamat lengkap sekretariat atau domisili panitia..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500 resize-none"
                    />
                  </div>
                </div>

                <div className="border-t border-slate-800/80 pt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                      Penanggung Jawab (PIC)
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={contactPerson}
                        onChange={(e) => setContactPerson(e.target.value)}
                        placeholder="Nama PIC"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                      WhatsApp / Telepon
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="08xxxxxxxxxx"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                      Email Resmi
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="admin@sangsakala.com"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end pt-3 border-t border-slate-800">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-amber-500 text-slate-950 hover:bg-amber-400 shadow-md shadow-amber-500/20 disabled:opacity-50 cursor-pointer transition-all"
                  >
                    <Save className="w-4 h-4" />
                    <span>{saving ? "Menyimpan..." : "Simpan Perubahan Organisasi"}</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Side Info & Linked Events */}
            <div className="space-y-4">
              <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3">
                <div className="text-xs font-mono uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-amber-400" />
                  <span>Status Sistem</span>
                </div>
                <div className="text-xs text-slate-300 leading-relaxed">
                  Organisasi ini mengelola multi-turnamen dan modul keuangan dengan standar akuntansi terverifikasi (SSOT).
                </div>
                <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 space-y-1 font-mono">
                  <div>ID: {org?.id?.slice(0, 13)}...</div>
                  <div>Dibuat: {org?.createdAt ? new Date(org.createdAt).toLocaleDateString("id-ID") : "-"}</div>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3">
                <div className="text-xs font-mono uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-sky-400" />
                  <span>Turnamen Tertaut ({events.length})</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Seluruh pengajuan biaya, honorarium wasit, dan registrasi turnamen di bawah ini dikonsolidasikan ke sistem keuangan.
                </p>

                <div className="space-y-2 pt-1 max-h-60 overflow-y-auto pr-1">
                  {events.map((ev) => (
                    <div
                      key={ev.id}
                      className="p-2.5 rounded-xl bg-slate-950 border border-slate-800/80 text-xs flex items-center justify-between"
                    >
                      <div>
                        <div className="font-semibold text-white">{ev.name}</div>
                        <div className="text-[10px] text-slate-500 font-mono">{ev.slug}</div>
                      </div>
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 uppercase font-semibold">
                        {ev.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AccessGuard>
  );
}
