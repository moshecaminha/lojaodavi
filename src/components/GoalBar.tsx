import Image from "next/image";
import type { GoalSetting } from "@/lib/catalog";
import { brl } from "@/lib/format";

// A meta do Davi: mostra quanto falta para o sonho (valor atualizado no painel admin).
export function GoalBar({ goal, compact = false }: { goal: GoalSetting; compact?: boolean }) {
  if (!goal.enabled) return null;
  const pct = Math.max(0, Math.min(100, Math.round((goal.current / Math.max(goal.target, 1)) * 100)));
  return (
    <div className={`flex items-center gap-4 rounded-2xl bg-navy p-4 text-white ${compact ? "" : "md:p-5"}`}>
      {!compact && <Image src="/brand/davi.png" alt="Davi" width={64} height={64} className="h-16 w-16 rounded-full border-[3px] border-sun object-cover" />}
      <div className="flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-display text-lg font-extrabold">{goal.title} 🎮</p>
          <p className="text-sm font-bold text-sun">{pct}%</p>
        </div>
        <div className="mt-2 h-4 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progresso da meta">
          <div className="animate-fill h-full rounded-full bg-sun" style={{ width: `${Math.max(pct, 3)}%` }} />
        </div>
        <p className="mt-1.5 text-xs text-white/75">{goal.message} {goal.target > 0 && `Meta: ${brl(goal.target)}.`}</p>
      </div>
    </div>
  );
}
