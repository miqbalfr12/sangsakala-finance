"use client";

import React from "react";
import { getRoleInfo } from "@/lib/roles";
import { ShieldCheck, LucideIcon } from "lucide-react";

interface PageHeaderProps {
  title: string;
  description: string;
  icon: LucideIcon;
  allowedRoles?: string[];
  actions?: React.ReactNode;
}

export function PageHeader({
  title,
  description,
  icon: Icon,
  allowedRoles,
  actions,
}: PageHeaderProps) {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800/60">
      <div>
        <div className="flex items-center gap-2.5">
          <span className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <Icon className="w-5 h-5" />
          </span>
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight leading-tight">{title}</h1>
            <p className="text-xs text-slate-400 mt-0.5">{description}</p>
          </div>
        </div>

        {/* Allowed Roles Badges */}
        {allowedRoles && allowedRoles.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 mt-3 pt-2.5 border-t border-slate-800/40">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-bold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-500/80" />
              <span>Wewenang Akses:</span>
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {allowedRoles.map((roleCode) => {
                const info = getRoleInfo(roleCode);
                return (
                  <span
                    key={roleCode}
                    className={`inline-flex items-center text-[10px] font-mono px-2 py-0.5 rounded-md border font-semibold ${info.badgeClass}`}
                    title={info.description}
                  >
                    {info.fullLabel}
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {actions && <div className="flex items-center gap-2.5 shrink-0">{actions}</div>}
    </div>
  );
}
