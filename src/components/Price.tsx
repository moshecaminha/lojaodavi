import { brl, discountPct, installments } from "@/lib/format";

export function Price({ price, compareAt, size = "md" }: { price: number; compareAt?: number | null; size?: "md" | "lg" }) {
  const off = discountPct(price, compareAt);
  const inst = installments(price);
  return (
    <div>
      {off > 0 && (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-ink/50 line-through">{brl(compareAt!)}</span>
          <span className="chip bg-green-100 text-green-800">-{off}%</span>
        </div>
      )}
      <div className={`font-display font-extrabold text-navy ${size === "lg" ? "text-4xl" : "text-xl"}`}>{brl(price)}</div>
      {inst.n > 1 && <div className="text-xs text-ink/60">ou {inst.n}x de {brl(inst.value)} sem juros</div>}
    </div>
  );
}
