import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";

export type WheelSegment = Database["public"]["Tables"]["wheel_segments"]["Row"];
export type WheelSpin = Database["public"]["Tables"]["wheel_spins"]["Row"];

const COOLDOWN_MS = 24 * 60 * 60 * 1000;

export const getWheelState = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [{ data: segments, error }, { data: spins }] = await Promise.all([
      context.supabase
        .from("wheel_segments")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      context.supabase
        .from("wheel_spins")
        .select("*")
        .eq("user_id", context.userId)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);
    if (error) throw new Error(error.message);

    const history = (spins ?? []) as WheelSpin[];
    const last = history[0] ? new Date(history[0].created_at).getTime() : null;
    const nextAvailableAt = last ? new Date(last + COOLDOWN_MS).toISOString() : null;

    return {
      segments: (segments ?? []) as WheelSegment[],
      history,
      nextAvailableAt,
      canSpin: !last || Date.now() - last >= COOLDOWN_MS,
    };
  });

/** The draw itself is decided by the database — the client only animates the result. */
export const spinWheel = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc("spin_wheel");
    if (error) throw new Error(error.message);
    return data as unknown as WheelSpin;
  });