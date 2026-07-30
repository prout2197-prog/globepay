import { useBrand } from "@/hooks/use-brand";
import { cn } from "@/lib/utils";

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  const { brand } = useBrand();

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span className="relative grid h-9 w-9 place-items-center rounded-[10px] bg-[image:var(--gradient-gold)] shadow-[var(--shadow-gold)]">
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <path
            d="M12 2.5 3.5 7v10L12 21.5 20.5 17V7L12 2.5Zm0 3.2 5.7 3v6.6l-5.7 3-5.7-3V8.7l5.7-3Z"
            fill="currentColor"
            className="text-ink"
          />
          <path d="M9.2 10.4h5.6v1.9H11v1.4h3.4v1.9H9.2v-5.2Z" fill="currentColor" className="text-ink" />
        </svg>
      </span>
      {!compact && (
        <span className="font-display text-[1.05rem] font-semibold tracking-tight text-foreground">
          {brand.name}
        </span>
      )}
    </span>
  );
}
