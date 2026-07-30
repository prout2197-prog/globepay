import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, Loader2, RotateCcw, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

export type OperationSpec<T> = {
  /** Short operation name, e.g. "Sign in". */
  title: string;
  /** Message shown in the success popup. */
  success: string;
  /** The work to perform. Throw to trigger the failure popup. */
  action: () => Promise<T>;
  /** Runs after the user acknowledges the success popup. */
  onAcknowledge?: (result: T) => void;
  /** Label of the confirm button in the success popup. */
  okLabel?: string;
};

type Phase =
  | { kind: "idle" }
  | { kind: "running"; title: string }
  | { kind: "success"; title: string; message: string; okLabel: string }
  | { kind: "error"; title: string; reason: string };

type Ctx = {
  run: <T>(spec: OperationSpec<T>) => Promise<T | undefined>;
  notifySuccess: (title: string, message: string) => void;
  notifyFailure: (title: string, reason: string) => void;
};

const OperationContext = createContext<Ctx | null>(null);

export function useOperation() {
  const ctx = useContext(OperationContext);
  if (!ctx) throw new Error("useOperation must be used inside <OperationFeedbackProvider>");
  return ctx;
}

/** Turns anything thrown into a human-readable reason. */
export function describeFailure(error: unknown): string {
  if (error instanceof Error && error.message) return cleanup(error.message);
  if (typeof error === "string" && error.trim()) return cleanup(error);
  if (error && typeof error === "object" && "message" in error) {
    const msg = (error as { message?: unknown }).message;
    if (typeof msg === "string" && msg.trim()) return cleanup(msg);
  }
  return "An unexpected error occurred. Please check your connection and try again.";
}

function cleanup(message: string) {
  const trimmed = message.replace(/^Error:\s*/i, "").trim();
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

export function OperationFeedbackProvider({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const pending = useRef<{ spec: OperationSpec<unknown>; resolve: (v: unknown) => void } | null>(null);
  const acknowledge = useRef<(() => void) | null>(null);

  const execute = useCallback(async (spec: OperationSpec<unknown>, resolve: (v: unknown) => void) => {
    setPhase({ kind: "running", title: spec.title });
    try {
      const result = await spec.action();
      acknowledge.current = spec.onAcknowledge ? () => spec.onAcknowledge?.(result) : null;
      setPhase({
        kind: "success",
        title: spec.title,
        message: spec.success,
        okLabel: spec.okLabel ?? "OK",
      });
      resolve(result);
    } catch (error) {
      acknowledge.current = null;
      setPhase({ kind: "error", title: spec.title, reason: describeFailure(error) });
      resolve(undefined);
    }
  }, []);

  const run = useCallback(
    <T,>(spec: OperationSpec<T>) =>
      new Promise<T | undefined>((resolve) => {
        pending.current = {
          spec: spec as OperationSpec<unknown>,
          resolve: resolve as (v: unknown) => void,
        };
        void execute(spec as OperationSpec<unknown>, resolve as (v: unknown) => void);
      }),
    [execute],
  );

  const notifySuccess = useCallback((title: string, message: string) => {
    pending.current = null;
    acknowledge.current = null;
    setPhase({ kind: "success", title, message, okLabel: "OK" });
  }, []);

  const notifyFailure = useCallback((title: string, reason: string) => {
    pending.current = null;
    acknowledge.current = null;
    setPhase({ kind: "error", title, reason: cleanup(reason) });
  }, []);

  function close() {
    const ack = acknowledge.current;
    acknowledge.current = null;
    pending.current = null;
    setPhase({ kind: "idle" });
    ack?.();
  }

  function retry() {
    const job = pending.current;
    if (!job) {
      setPhase({ kind: "idle" });
      return;
    }
    void execute(job.spec, job.resolve);
  }

  const open = phase.kind !== "idle";
  const dismissable = phase.kind === "success" || phase.kind === "error";

  return (
    <OperationContext.Provider value={{ run, notifySuccess, notifyFailure }}>
      {children}
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next && dismissable) close();
        }}
      >
        <DialogContent
          className="max-w-sm overflow-hidden border-border/70 bg-card/95 p-0 backdrop-blur-xl"
          onInteractOutside={(e) => {
            if (!dismissable) e.preventDefault();
          }}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={phase.kind}
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="px-7 pb-7 pt-9 text-center"
            >
              <Halo kind={phase.kind} />

              <DialogTitle className="mt-6 text-lg font-semibold tracking-tight text-foreground">
                {phase.kind === "running" && `${phase.title}…`}
                {phase.kind === "success" && "Operation successful"}
                {phase.kind === "error" && "Operation failed"}
                {phase.kind === "idle" && ""}
              </DialogTitle>

              <DialogDescription className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {phase.kind === "running" && "Securely processing your request. Please wait."}
                {phase.kind === "success" && phase.message}
                {phase.kind === "error" && phase.reason}
              </DialogDescription>

              {phase.kind === "error" && (
                <p className="mt-3 text-[0.68rem] uppercase tracking-[0.22em] text-muted-foreground/70">
                  {phase.title}
                </p>
              )}

              {phase.kind === "success" && (
                <Button variant="gilt" size="lg" className="mt-7 w-full shine" onClick={close}>
                  {phase.okLabel}
                </Button>
              )}

              {phase.kind === "error" && (
                <div className="mt-7 grid gap-2">
                  <Button variant="gilt" size="lg" className="w-full shine" onClick={retry}>
                    <RotateCcw className="h-4 w-4" />
                    Retry
                  </Button>
                  <Button variant="ghost" size="lg" className="w-full" onClick={close}>
                    Dismiss
                  </Button>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </DialogContent>
      </Dialog>
    </OperationContext.Provider>
  );
}

function Halo({ kind }: { kind: Phase["kind"] }) {
  const tone =
    kind === "success"
      ? "bg-gold/12 text-gold ring-gold/25"
      : kind === "error"
        ? "bg-destructive/12 text-destructive ring-destructive/25"
        : "bg-secondary text-muted-foreground ring-border";

  return (
    <motion.div
      initial={{ scale: 0.7, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 240, damping: 18 }}
      className={`mx-auto grid h-16 w-16 place-items-center rounded-full ring-1 ${tone}`}
    >
      {kind === "success" && <CheckCircle2 className="h-8 w-8" />}
      {kind === "error" && <XCircle className="h-8 w-8" />}
      {kind === "running" && <Loader2 className="h-7 w-7 animate-spin" />}
    </motion.div>
  );
}
