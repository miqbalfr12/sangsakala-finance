export interface RoleInfo {
  code: string;
  shortLabel: string;
  fullLabel: string;
  description: string;
  badgeClass: string;
}

export const ROLE_DEFINITIONS: Record<string, RoleInfo> = {
  platform_admin: {
    code: "platform_admin",
    shortLabel: "Admin Sangsakala Finansial",
    fullLabel: "Admin Sangsakala Finansial (Platform Master)",
    description: "Pengendali induk sistem, pendaftaran organisasi baru, dan pemetaan turnamen lintas organisasi.",
    badgeClass: "bg-rose-500/10 text-rose-400 border-rose-500/30",
  },
  org_admin: {
    code: "org_admin",
    shortLabel: "Admin Organisasi",
    fullLabel: "Admin Organisasi (org_admin)",
    description: "Pengelolaan sistem internal organisasi, master rekening kas/bank, pagu anggaran, serta personil panitia.",
    badgeClass: "bg-amber-500/10 text-amber-400 border-amber-500/30",
  },
  approver: {
    code: "approver",
    shortLabel: "Ketua Pelaksana",
    fullLabel: "Ketua Pelaksana (approver)",
    description: "Otorisasi, persetujuan nominal pengeluaran, penolakan, atau permintaan revisi pengajuan dana.",
    badgeClass: "bg-sky-500/10 text-sky-400 border-sky-500/30",
  },
  treasurer: {
    code: "treasurer",
    shortLabel: "Bendahara",
    fullLabel: "Bendahara (treasurer)",
    description: "Eksekusi pencairan antrean Ready to Pay, pemilihan rekening kas/bank, dan pencatatan buku jurnal.",
    badgeClass: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
  },
  applicant: {
    code: "applicant",
    shortLabel: "Pengaju Dana",
    fullLabel: "Pengaju Dana (applicant)",
    description: "Pengisian form pengajuan belanja operasional (Sie Logistik, Acara, Konsumsi) dan honorarium wasit.",
    badgeClass: "bg-indigo-500/10 text-indigo-400 border-indigo-500/30",
  },
  auditor: {
    code: "auditor",
    shortLabel: "Pengawas / LPJ",
    fullLabel: "Pengawas / LPJ (auditor)",
    description: "Akses pantau (Read-Only) ringkasan, buku jurnal, mutasi kas, dan rekap realisasi untuk LPJ.",
    badgeClass: "bg-purple-500/10 text-purple-400 border-purple-500/30",
  },
};

export const getRoleInfo = (code: string): RoleInfo => {
  return (
    ROLE_DEFINITIONS[code] || {
      code,
      shortLabel: code.toUpperCase(),
      fullLabel: `${code.toUpperCase()} (${code})`,
      description: "Peran pengguna sistem",
      badgeClass: "bg-slate-800 text-slate-300 border-slate-700",
    }
  );
};
