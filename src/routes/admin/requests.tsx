import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { motion } from "motion/react";
import { 
  Loader2, 
  Search, 
  CheckCircle, 
  XCircle, 
  Filter, 
  Clock, 
  FileText,
  User 
} from "lucide-react";

import { AdminShell } from "@/components/admin/AdminShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useOperation } from "@/components/feedback/OperationFeedback";
import { adminListTransactions, adminReviewTransaction } from "@/lib/admin.functions";
import { formatCents } from "@/lib/money";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/requests")({
  head: () => ({
    meta: [
      { title: "Money Requests | Admin Console" },
      { name: "description", content: "Review and approve deposits, withdrawals, and platform transfers." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminRequestsPage,
});

type Tab = "pending" | "completed" | "all";

function AdminRequestsPage() {
  const qc = useQueryClient();
  const op = useOperation();
  const listTransactions = useServerFn(adminListTransactions);
  const reviewTransaction = useServerFn(adminReviewTransaction);

  const { data: items = [], isLoading, refetch } = useQuery({
    queryKey: ["admin-transactions"],
    queryFn: () => listTransactions(),
  });

  const [activeTab, setActiveTab] = useState<Tab>("pending");
  const [filterType, setFilterType] = useState<"all" | "deposit" | "withdrawal">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [reviewingTx, setReviewingTx] = useState<typeof items[0] | null>(null);
  const [reviewNote, setReviewNote] = useState("");

  async function handleReview(decision: "approved" | "rejected") {
    if (!reviewingTx) return;

    await op.run({
      title: `${decision === "approved" ? "Approve" : "Reject"} request`,
      success: `Transaction has been ${decision} successfully.`,
      action: async () => {
        await reviewTransaction({
          data: {
            tx_id: reviewingTx.tx.id,
            decision,
            admin_note: reviewNote || undefined,
          },
        });
      },
      onAcknowledge: () => {
        setReviewingTx(null);
        setReviewNote("");
        refetch();
      },
    });
  }

  // Filter items
  const filteredItems = items.filter((item) => {
    // 1. Filter by Status (Tab)
    if (activeTab === "pending" && item.tx.status !== "pending") return false;
    if (activeTab === "completed" && item.tx.status === "pending") return false;

    // 2. Filter by Type
    if (filterType !== "all" && item.tx.type !== filterType) return false;

    // 3. Search Query
    if (searchQuery) {
      const term = searchQuery.toLowerCase();
      const ref = (item.tx.reference ?? "").toLowerCase();
      const userName = (item.user?.full_name ?? "").toLowerCase();
      const userEmail = (item.user?.email ?? "").toLowerCase();
      const accountNo = (item.user?.account_no ?? "").toLowerCase();
      const method = (item.tx.method_name ?? "").toLowerCase();

      return (
        ref.includes(term) ||
        userName.includes(term) ||
        userEmail.includes(term) ||
        accountNo.includes(term) ||
        method.includes(term)
      );
    }

    return true;
  });

  return (
    <AdminShell title="Money Requests" subtitle="Review and moderate pending deposits, withdrawals, and bank wire transfers">
      <div className="space-y-6">
        {/* Tabs */}
        <div className="flex border-b border-border/80">
          <button
            onClick={() => setActiveTab("pending")}
            className={cn(
              "px-5 py-3 text-sm font-medium border-b-2 -mb-[2px] transition-colors relative",
              activeTab === "pending" 
                ? "border-gold text-foreground font-semibold" 
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            Pending Requests
            {items.filter(i => i.tx.status === "pending").length > 0 && (
              <span className="ml-2 bg-gold/15 text-gold text-[10px] font-bold px-2 py-0.5 rounded-full">
                {items.filter(i => i.tx.status === "pending").length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab("completed")}
            className={cn(
              "px-5 py-3 text-sm font-medium border-b-2 -mb-[2px] transition-colors",
              activeTab === "completed" 
                ? "border-gold text-foreground font-semibold" 
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            Completed & Rejected
          </button>
          <button
            onClick={() => setActiveTab("all")}
            className={cn(
              "px-5 py-3 text-sm font-medium border-b-2 -mb-[2px] transition-colors",
              activeTab === "all" 
                ? "border-gold text-foreground font-semibold" 
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            All Ledger Logs
          </button>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 gap-3 max-w-xl">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search reference, user name, email, or method..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-9 text-sm"
              />
            </div>
            <div className="w-40">
              <Select value={filterType} onValueChange={(val: any) => setFilterType(val)}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="deposit">Deposits</SelectItem>
                  <SelectItem value="withdrawal">Withdrawals</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Found {filteredItems.length} transactions
          </p>
        </div>

        {/* Table List */}
        {isLoading ? (
          <div className="grid place-items-center py-24">
            <Loader2 className="h-6 w-6 animate-spin text-gold" />
          </div>
        ) : (
          <div className="surface-glass rounded-2xl border overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b text-xs uppercase tracking-wider text-muted-foreground bg-secondary/30">
                  <th className="px-5 py-4 font-medium">Customer</th>
                  <th className="px-5 py-4 font-medium">Tx Details</th>
                  <th className="px-5 py-4 font-medium">Method</th>
                  <th className="px-5 py-4 font-medium">Amount</th>
                  <th className="px-5 py-4 font-medium">Date</th>
                  <th className="px-5 py-4 font-medium">Status</th>
                  <th className="px-5 py-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredItems.map(({ tx, user }, idx) => (
                  <motion.tr
                    key={tx.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.02 }}
                    className="hover:bg-secondary/25 transition-colors"
                  >
                    <td className="px-5 py-4">
                      <div className="min-w-[160px]">
                        <p className="font-medium text-foreground">{user?.full_name || "Unverified User"}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{user?.email || "—"}</p>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="min-w-[150px]">
                        <p className="font-mono text-xs text-foreground font-medium">{tx.reference || "—"}</p>
                        <p className="text-[10px] text-muted-foreground capitalize mt-0.5">Type: {tx.type}</p>
                      </div>
                    </td>
                    <td className="px-5 py-4 font-medium capitalize text-xs">
                      {tx.method_name || "Internal"}
                    </td>
                    <td className="px-5 py-4 font-semibold">
                      {formatCents(Number(tx.amount_cents), tx.currency)}
                    </td>
                    <td className="px-5 py-4 text-xs text-muted-foreground">
                      {new Date(tx.created_at).toLocaleString()}
                    </td>
                    <td className="px-5 py-4">
                      <Badge
                        variant="outline"
                        className={cn(
                          "uppercase tracking-wider text-[9px] px-1.5 py-0.5",
                          tx.status === "approved" && "border-gold/40 text-gold",
                          tx.status === "pending" && "border-amber-500/40 text-amber-500",
                          tx.status === "rejected" && "border-destructive/40 text-destructive"
                        )}
                      >
                        {tx.status}
                      </Badge>
                    </td>
                    <td className="px-5 py-4 text-right">
                      {tx.status === "pending" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 text-xs hover:border-gold/40"
                          onClick={() => setReviewingTx({ tx, user })}
                        >
                          Review
                        </Button>
                      ) : (
                        <Dialog>
                          {/* Viewer trigger if already reviewed */}
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 text-xs text-muted-foreground hover:text-foreground"
                            asChild
                          >
                            <span className="cursor-pointer flex items-center gap-1">
                              <FileText className="h-3.5 w-3.5" /> Details
                            </span>
                          </Button>
                          <DialogContent className="bg-card">
                            <DialogHeader>
                              <DialogTitle>Transaction Details</DialogTitle>
                              <DialogDescription>
                                Reference: {tx.reference}
                              </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-3 py-4 text-sm">
                              <div className="flex justify-between border-b pb-2">
                                <span className="text-muted-foreground">Client Name:</span>
                                <span className="font-medium">{user?.full_name || "—"}</span>
                              </div>
                              <div className="flex justify-between border-b pb-2">
                                <span className="text-muted-foreground">Transaction ID:</span>
                                <span className="font-mono text-xs">{tx.id}</span>
                              </div>
                              <div className="flex justify-between border-b pb-2">
                                <span className="text-muted-foreground">Type / Method:</span>
                                <span className="font-medium capitalize">{tx.type} ({tx.method_name || "ledger"})</span>
                              </div>
                              <div className="flex justify-between border-b pb-2">
                                <span className="text-muted-foreground">Amount:</span>
                                <span className="font-semibold">{formatCents(Number(tx.amount_cents), tx.currency)}</span>
                              </div>
                              <div className="flex justify-between border-b pb-2">
                                <span className="text-muted-foreground">Submission Date:</span>
                                <span>{new Date(tx.created_at).toLocaleString()}</span>
                              </div>
                              {tx.admin_note && (
                                <div className="p-3 bg-secondary/15 rounded-xl border mt-3">
                                  <p className="text-[10px] uppercase text-gold font-semibold">Compliance Note</p>
                                  <p className="text-xs text-foreground mt-1">{tx.admin_note}</p>
                                </div>
                              )}
                            </div>
                          </DialogContent>
                        </Dialog>
                      )}
                    </td>
                  </motion.tr>
                ))}
                {filteredItems.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-muted-foreground">
                      No requests found matching current filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Review Dialog */}
        <Dialog open={Boolean(reviewingTx)} onOpenChange={(open) => { if (!open) setReviewingTx(null); }}>
          <DialogContent className="bg-card w-full max-w-md">
            <DialogHeader>
              <DialogTitle>Review Transaction Request</DialogTitle>
              <DialogDescription>
                Verify payment metadata before approving or rejecting funds release.
              </DialogDescription>
            </DialogHeader>

            {reviewingTx && (
              <div className="space-y-4 my-2 text-sm">
                <div className="rounded-xl border p-4 bg-secondary/15 space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">User Profile:</span>
                    <span className="font-medium text-foreground">{reviewingTx.user?.full_name} ({reviewingTx.user?.email})</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Reference Code:</span>
                    <span className="font-mono text-foreground font-semibold">{reviewingTx.tx.reference}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Method Channel:</span>
                    <span className="font-medium capitalize text-foreground">{reviewingTx.tx.method_name}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Amount:</span>
                    <span className="font-semibold text-gold">{formatCents(Number(reviewingTx.tx.amount_cents), reviewingTx.tx.currency)}</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="review-note">Compliance / Audit Note (Optional)</Label>
                  <Input 
                    id="review-note"
                    placeholder="E.g., Bank wire confirmed, txn hash, rejection reason..."
                    value={reviewNote}
                    onChange={(e) => setReviewNote(e.target.value)}
                    className="h-9 text-xs"
                    maxLength={300}
                  />
                </div>
              </div>
            )}

            <DialogFooter className="grid grid-cols-2 gap-2 mt-4 sm:space-x-0">
              <Button
                variant="outline"
                className="w-full text-destructive border-destructive/25 hover:bg-destructive/10 hover:text-destructive h-9 text-xs"
                onClick={() => handleReview("rejected")}
              >
                Reject Request
              </Button>
              <Button
                variant="gilt"
                className="w-full h-9 text-xs"
                onClick={() => handleReview("approved")}
              >
                Approve & Settle
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminShell>
  );
}
