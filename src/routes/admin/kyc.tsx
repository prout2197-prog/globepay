import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, ExternalLink, Loader2, X } from "lucide-react";

import { AdminShell } from "@/components/admin/AdminShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useOperation } from "@/components/feedback/OperationFeedback";
import { STATUS_TONE } from "@/lib/money";
import { adminListKyc, adminReviewKyc, adminSignKycDocument } from "@/lib/admin.functions";

export const Route = createFileRoute("/admin/kyc")({
  head: () => ({
    meta: [
      { title: "Verification Queue | Global Next Pay Admin" },
      { name: "description", content: "Review identity documents and approve member verification." },
      { property: "og:title", content: "Verification Queue | Global Next Pay Admin" },
      { property: "og:description", content: "Review identity documents and approve member verification." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: KycPage,
});

const FILTERS = ["pending", "approved", "rejected", "all"] as const;

function KycPage() {
  const list = useServerFn(adminListKyc);
  const review = useServerFn(adminReviewKyc);
  const sign = useServerFn(adminSignKycDocument);
  const op = useOperation();
  const qc = useQueryClient();

  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("pending");
  const [notes, setNotes] = useState<Record<string, string>>({});

  const query = useQuery({ queryKey: ["admin-kyc"], queryFn: () => list() });

  const rows = useMemo(() => {
    const all = query.data ?? [];
    return filter === "all" ? all : all.filter((r) => r.kyc.status === filter);
  }, [query.data, filter]);

  async function openDocument(path: string) {
    const result = await sign({ data: { path } });
    if (result?.url) window.open(result.url, "_blank", "noopener,noreferrer");
    else op.notifyFailure("Open document", "That document could not be retrieved.");
  }

  function decide(id: string, decision: "approved" | "rejected") {
    void op.run({
      title: decision === "approved" ? "Approve verification" : "Reject verification",
      success: "The member has been notified of the outcome on their dashboard.",
      action: async () => {
        await review({ data: { submission_id: id, decision, notes: notes[id]?.trim() || undefined } });
      },
      onAcknowledge: () => {
        void qc.invalidateQueries({ queryKey: ["admin-kyc"] });
        void qc.invalidateQueries({ queryKey: ["admin-overview"] });
      },
    });
  }

  return (
    <AdminShell title="Verification queue" subtitle="Identity documents held in encrypted, private storage">
      <div className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Button key={f} size="sm" variant={filter === f ? "gilt" : "outline"} onClick={() => setFilter(f)}>
            {f}
          </Button>
        ))}
      </div>

      {query.isLoading ? (
        <div className="grid place-items-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-gold" />
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map(({ kyc, user }) => {
            const docs = [
              ["Front", kyc.front_path],
              ["Back", kyc.back_path],
              ["Selfie", kyc.selfie_path],
              ["Proof of address", kyc.proof_of_address_path],
            ].filter(([, path]) => Boolean(path)) as [string, string][];

            return (
              <article key={kyc.id} className="surface-glass rounded-2xl border p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{(user as any)?.full_name ?? "Unknown member"}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {(user as any)?.email} · {kyc.country_code} · {kyc.document_type} · {kyc.document_number}
                    </p>
                    {kyc.tax_id && <p className="text-xs text-muted-foreground">Tax ID: {kyc.tax_id}</p>}
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[0.6rem] uppercase tracking-[0.16em] ring-1 ${
                      STATUS_TONE[kyc.status] ?? "bg-muted text-muted-foreground ring-border"
                    }`}
                  >
                    {kyc.status}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {docs.map(([label, path]) => (
                    <Button key={label} size="sm" variant="outline" onClick={() => openDocument(path)}>
                      <ExternalLink className="h-3.5 w-3.5" /> {label}
                    </Button>
                  ))}
                </div>

                {kyc.status === "pending" && (
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <Input
                      value={notes[kyc.id] ?? ""}
                      onChange={(e) => setNotes((n) => ({ ...n, [kyc.id]: e.target.value }))}
                      placeholder="Reviewer notes (shown to the member)"
                      className="h-10 max-w-sm"
                    />
                    <Button size="sm" variant="gilt" onClick={() => decide(kyc.id, "approved")}>
                      <Check className="h-4 w-4" /> Approve
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => decide(kyc.id, "rejected")}>
                      <X className="h-4 w-4" /> Reject
                    </Button>
                  </div>
                )}
                {kyc.review_notes && (
                  <p className="mt-3 text-xs text-muted-foreground">Notes: {kyc.review_notes}</p>
                )}
              </article>
            );
          })}
          {rows.length === 0 && (
            <p className="rounded-2xl border py-12 text-center text-sm text-muted-foreground">
              Nothing in this queue.
            </p>
          )}
        </div>
      )}
    </AdminShell>
  );
}