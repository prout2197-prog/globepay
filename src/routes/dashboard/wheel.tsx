import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { motion, useAnimation } from "motion/react";
import { Loader2, Sparkles } from "lucide-react";

import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { RequireAuth } from "@/components/dashboard/RequireAuth";
import { Button } from "@/components/ui/button";
import { useOperation } from "@/components/feedback/OperationFeedback";
import { formatCents } from "@/lib/money";
import { getWheelState, spinWheel, type WheelSegment } from "@/lib/wheel.functions";

export const Route = createFileRoute("/dashboard/wheel")({
  head: () => ({
    meta: [
      { title: "Lucky Wheel — Global Next Pay" },
      { name: "description", content: "Spin the daily lucky wheel and win credit straight into your wallet." },
      { property: "og:title", content: "Lucky Wheel — Global Next Pay" },
      { property: "og:description", content: "Spin the daily lucky wheel and win wallet credit." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <RequireAuth>
      <WheelPage />
    </RequireAuth>
  ),
});

function WheelPage() {
  const fetchState = useServerFn(getWheelState);
  const spin = useServerFn(spinWheel);
  const op = useOperation();
  const qc = useQueryClient();
  const controls = useAnimation();
  const [spinning, setSpinning] = useState(false);
  const [turns, setTurns] = useState(0);

  const query = useQuery({ queryKey: ["wheel-state"], queryFn: () => fetchState() });
  const segments = query.data?.segments ?? [];
  const slice = segments.length ? 360 / segments.length : 0;

  async function onSpin() {
    if (spinning || !segments.length) return;
    setSpinning(true);
    try {
      const result = await spin();
      const index = Math.max(0, segments.findIndex((s) => s.id === result.segment_id));
      const target = turns + 6 * 360 + (360 - (index * slice + slice / 2));
      setTurns(target);
      await controls.start({ rotate: target, transition: { duration: 4.2, ease: [0.16, 1, 0.3, 1] } });
      op.notifySuccess(
        "Lucky wheel",
        Number(result.prize_cents) > 0
          ? `You won ${formatCents(Number(result.prize_cents))} — credited to your wallet.`
          : `${result.label}. Better luck on your next spin.`,
      );
      void qc.invalidateQueries({ queryKey: ["wheel-state"] });
      void qc.invalidateQueries({ queryKey: ["wallet-summary"] });
      void qc.invalidateQueries({ queryKey: ["my-transactions"] });
    } catch (error) {
      op.notifyFailure("Lucky wheel", error instanceof Error ? error.message : "The spin could not be completed.");
    } finally {
      setSpinning(false);
    }
  }

  return (
    <DashboardShell title="Lucky wheel" subtitle="One free spin every 24 hours — winnings land in your wallet.">
      {query.isLoading ? (
        <div className="grid place-items-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-gold" />
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="flex flex-col items-center rounded-3xl border bg-card/70 p-8">
            <div className="relative">
              <div className="absolute left-1/2 top-[-10px] z-10 h-0 w-0 -translate-x-1/2 border-x-[10px] border-t-[18px] border-x-transparent border-t-gold" />
              <motion.div animate={controls} className="h-[300px] w-[300px] rounded-full sm:h-[380px] sm:w-[380px]">
                <Wheel segments={segments} />
              </motion.div>
            </div>
            <Button
              variant="gilt"
              size="xl"
              className="mt-8 shine"
              onClick={onSpin}
              disabled={spinning || !query.data?.canSpin || segments.length === 0}
            >
              <Sparkles className="h-4 w-4" />
              {spinning ? "Spinning…" : query.data?.canSpin ? "Spin the wheel" : "Come back tomorrow"}
            </Button>
            {!query.data?.canSpin && query.data?.nextAvailableAt && (
              <p className="mt-3 text-xs text-muted-foreground">
                Next spin available {new Date(query.data.nextAvailableAt).toLocaleString()}
              </p>
            )}
          </div>

          <section className="rounded-3xl border bg-card/70">
            <h2 className="border-b px-5 py-3.5 text-sm font-semibold">Your spins</h2>
            <div className="divide-y">
              {(query.data?.history ?? []).map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                  <span className="truncate text-muted-foreground">
                    {s.label} · {new Date(s.created_at).toLocaleDateString()}
                  </span>
                  <span className="tabular-nums">{formatCents(Number(s.prize_cents))}</span>
                </div>
              ))}
              {(query.data?.history ?? []).length === 0 && (
                <p className="px-5 py-10 text-center text-sm text-muted-foreground">No spins yet.</p>
              )}
            </div>
          </section>
        </div>
      )}
    </DashboardShell>
  );
}

function Wheel({ segments }: { segments: WheelSegment[] }) {
  const count = segments.length || 1;
  const slice = 360 / count;
  const r = 100;

  return (
    <svg viewBox="0 0 200 200" className="h-full w-full drop-shadow-xl">
      {segments.map((seg, i) => {
        const start = (i * slice - 90) * (Math.PI / 180);
        const end = ((i + 1) * slice - 90) * (Math.PI / 180);
        const x1 = 100 + r * Math.cos(start);
        const y1 = 100 + r * Math.sin(start);
        const x2 = 100 + r * Math.cos(end);
        const y2 = 100 + r * Math.sin(end);
        const mid = (i * slice + slice / 2 - 90) * (Math.PI / 180);
        const tx = 100 + 62 * Math.cos(mid);
        const ty = 100 + 62 * Math.sin(mid);
        return (
          <g key={seg.id}>
            <path
              d={`M100,100 L${x1},${y1} A${r},${r} 0 ${slice > 180 ? 1 : 0},1 ${x2},${y2} Z`}
              fill={seg.color}
              stroke="rgba(255,255,255,0.14)"
              strokeWidth="0.6"
            />
            <text
              x={tx}
              y={ty}
              fill="#fff"
              fontSize="8"
              textAnchor="middle"
              dominantBaseline="middle"
              transform={`rotate(${i * slice + slice / 2} ${tx} ${ty})`}
            >
              {seg.label}
            </text>
          </g>
        );
      })}
      <circle cx="100" cy="100" r="12" fill="hsl(var(--card))" stroke="rgba(255,255,255,0.3)" />
    </svg>
  );
}