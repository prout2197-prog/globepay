import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { cn } from "@/lib/utils";

export type CardTier = "basic" | "gold" | "platinum" | "world" | "elite" | "business";

const TIER_SKIN: Record<CardTier, { label: string; sheet: string; ink: string; accent: string }> = {
  basic: {
    label: "Basic Premium",
    sheet: "linear-gradient(135deg, oklch(0.3 0.05 168), oklch(0.17 0.03 165))",
    ink: "oklch(0.95 0.01 95)",
    accent: "oklch(0.7 0.13 168)",
  },
  gold: {
    label: "Gold",
    sheet: "linear-gradient(135deg, oklch(0.84 0.09 90), oklch(0.55 0.09 74))",
    ink: "oklch(0.18 0.03 90)",
    accent: "oklch(0.25 0.04 90)",
  },
  platinum: {
    label: "Platinum",
    sheet: "linear-gradient(135deg, oklch(0.86 0.01 240), oklch(0.55 0.015 240))",
    ink: "oklch(0.18 0.01 240)",
    accent: "oklch(0.3 0.02 240)",
  },
  world: {
    label: "World",
    sheet: "linear-gradient(135deg, oklch(0.42 0.11 200), oklch(0.16 0.04 250))",
    ink: "oklch(0.96 0.01 95)",
    accent: "oklch(0.78 0.107 88)",
  },
  elite: {
    label: "World Elite",
    sheet: "linear-gradient(135deg, oklch(0.2 0.03 300), oklch(0.11 0.02 165))",
    ink: "oklch(0.93 0.03 88)",
    accent: "oklch(0.78 0.107 88)",
  },
  business: {
    label: "Business",
    sheet: "linear-gradient(135deg, oklch(0.32 0.07 168), oklch(0.13 0.02 165))",
    ink: "oklch(0.95 0.01 95)",
    accent: "oklch(0.78 0.107 88)",
  },
};

/** Deterministic pseudo-random so a given holder always gets the same display card. */
function seeded(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export function generateCardDetails(holder: string, tier: CardTier, seedKey = holder) {
  const rand = seeded(`${seedKey}:${tier}`);
  const prefix = tier === "elite" || tier === "world" ? "5" : "4";
  let digits = prefix;
  while (digits.length < 16) digits += Math.floor(rand() * 10).toString();
  const groups = digits.match(/.{1,4}/g) ?? [];
  const month = String(1 + Math.floor(rand() * 12)).padStart(2, "0");
  const year = String(28 + Math.floor(rand() * 5));
  return {
    number: groups.join(" "),
    masked: `•••• •••• •••• ${groups[3]}`,
    expiry: `${month}/${year}`,
    cvv: String(Math.floor(rand() * 900) + 100),
    holder: holder.toUpperCase(),
    scheme: prefix === "4" ? "VISA" : "MASTERCARD",
  };
}

export type CardFace = {
  number: string;
  masked: string;
  expiry: string;
  cvv: string;
  holder: string;
  scheme: string;
};

type Props = {
  holder?: string;
  tier?: CardTier;
  reveal?: boolean;
  interactive?: boolean;
  className?: string;
  /** Real, issued card details. When present, no demo details are generated. */
  face?: CardFace;
};


/** Tilting 3D virtual card. Purely presentational. */
export function VirtualCard({
  holder = "YOUR NAME",
  tier = "elite",
  reveal = false,
  interactive = true,
  className,
  face,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [generated, setGenerated] = useState(() => generateCardDetails(holder, tier));
  const skin = TIER_SKIN[tier];
  const details = face ?? generated;

  useEffect(() => {
    setGenerated(generateCardDetails(holder, tier));
  }, [holder, tier]);


  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const rx = useSpring(useTransform(py, [-0.5, 0.5], [12, -12]), { stiffness: 140, damping: 16 });
  const ry = useSpring(useTransform(px, [-0.5, 0.5], [-16, 16]), { stiffness: 140, damping: 16 });

  return (
    <motion.div
      ref={ref}
      className={cn("relative aspect-[1.586/1] w-full max-w-[26rem] [perspective:1400px]", className)}
      onPointerMove={(e) => {
        if (!interactive || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        px.set((e.clientX - r.left) / r.width - 0.5);
        py.set((e.clientY - r.top) / r.height - 0.5);
      }}
      onPointerLeave={() => {
        px.set(0);
        py.set(0);
      }}
    >
      <motion.div
        style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d", background: skin.sheet }}
        className="grain relative h-full w-full overflow-hidden rounded-2xl p-6 shadow-[var(--shadow-lift)] ring-1 ring-white/10"
      >
        <div
          className="pointer-events-none absolute -left-1/3 top-0 h-full w-2/3 opacity-40"
          style={{
            background:
              "linear-gradient(100deg, transparent, color-mix(in oklab, white 45%, transparent), transparent)",
            transform: "skewX(-18deg)",
          }}
        />
        <div className="relative flex h-full flex-col justify-between" style={{ color: skin.ink }}>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[0.6rem] uppercase tracking-[0.32em] opacity-70">{skin.label}</p>
              <div
                className="mt-4 h-8 w-11 rounded-[6px]"
                style={{
                  background: "linear-gradient(135deg, oklch(0.86 0.09 90), oklch(0.62 0.1 80))",
                  boxShadow: "inset 0 0 0 1px rgba(0,0,0,.25)",
                }}
              />
            </div>
            <span className="font-display text-sm font-semibold tracking-[0.18em]">{details.scheme}</span>
          </div>

          <p className="font-mono text-[1.15rem] tracking-[0.16em] tabular-nums sm:text-[1.35rem]">
            {reveal ? details.number : details.masked}
          </p>

          <div className="flex items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[0.55rem] uppercase tracking-[0.28em] opacity-65">Card Holder</p>
              <p className="truncate font-display text-sm tracking-[0.14em]">{details.holder}</p>
            </div>
            <div className="text-right">
              <p className="text-[0.55rem] uppercase tracking-[0.28em] opacity-65">Expires</p>
              <p className="font-mono text-sm tabular-nums">{details.expiry}</p>
            </div>
            <div className="text-right">
              <p className="text-[0.55rem] uppercase tracking-[0.28em] opacity-65">CVV</p>
              <p className="font-mono text-sm tabular-nums">{reveal ? details.cvv : "•••"}</p>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

export const CARD_TIERS = Object.entries(TIER_SKIN).map(([value, v]) => ({
  value: value as CardTier,
  label: v.label,
}));
