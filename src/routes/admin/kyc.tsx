import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { motion } from "motion/react";
import { 
  Loader2, 
  Search, 
  Eye, 
  CheckSquare, 
  XSquare, 
  ExternalLink,
  ShieldCheck,
  UserCheck 
} from "lucide-react";

import { AdminShell } from "@/components/admin/AdminShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useOperation } from "@/components/feedback/OperationFeedback";
import { adminListKyc, adminReviewKyc, adminSignKycDocument } from "@/lib/admin.functions";
import { getCountry } from "@/lib/countries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/kyc")({
  head: () => ({
    meta: [
      { title: "KYC Verification Queue | Admin Console" },
      { name: "description", content: "Verify client identities, inspect documents, and manage platform compliance." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminKycPage,
});

type Tab = "pending" | "approved" | "rejected" | "all";

function AdminKycPage() {
  const qc = useQueryClient();
  const op = useOperation();
  const listKyc = useServerFn(adminListKyc);
  const reviewKyc = useServerFn(adminReviewKyc);
  const signDocument = useServerFn(adminSignKycDocument);

  const { data: items = [], isLoading, refetch } = useQuery({
    queryKey: ["admin-kyc"],
    queryFn: () => listKyc(),
  });

  const [activeTab, setActiveTab] = useState<Tab>("pending");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSubmission, setSelectedSubmission] = useState<typeof items[0] | null>(null);
  const [reviewNote, setReviewNote] = useState("");

  // Keep track of signed URL loading state
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [loadingUrls, setLoadingUrls] = useState<Record<string, boolean>>({});

  async function handleSignDoc(path: string) {
    if (signedUrls[path]) {
      window.open(signedUrls[path], "_blank");
      return;
    }

    setLoadingUrls(prev => ({ ...prev, [path]: true }));
    try {
      const result = await signDocument({ data: { path } });
      if (result?.url) {
        setSignedUrls(prev => ({ ...prev, [path]: result.url! }));
        window.open(result.url, "_blank");
      } else {
        throw new Error("No URL returned from server.");
      }
    } catch (err: any) {
      console.error(err);
      alert(`Could not sign document: ${err.message}`);
    } finally {
      setLoadingUrls(prev => ({ ...prev, [path]: false }));
    }
  }

  async function handleReview(decision: "approved" | "rejected") {
    if (!selectedSubmission) return;

    await op.run({
      title: `${decision === "approved" ? "Approve" : "Reject"} verification`,
      success: `KYC submission has been ${decision} successfully.`,
      action: async () => {
        await reviewKyc({
          data: {
            submission_id: selectedSubmission.kyc.id,
            decision,
            notes: reviewNote || undefined,
          },
        });
      },
      onAcknowledge: () => {
        setSelectedSubmission(null);
        setReviewNote("");
        refetch();
      },
    });
  }

  // Filter items
  const filteredItems = items.filter((item) => {
    // 1. Filter by Status (Tab)
    if (activeTab === "pending" && item.kyc.status !== "pending") return false;
    if (activeTab === "approved" && item.kyc.status !== "approved") return false;
    if (activeTab === "rejected" && item.kyc.status !== "rejected") return false;

    // 2. Search Query
    if (searchQuery) {
      const term = searchQuery.toLowerCase();
      const userName = (item.user?.full_name ?? "").toLowerCase();
      const userEmail = (item.user?.email ?? "").toLowerCase();
      const docNo = (item.kyc.document_number ?? "").toLowerCase();
      const country = getCountry(item.kyc.country_code).name.toLowerCase();

      return (
        userName.includes(term) ||
        userEmail.includes(term) ||
        docNo.includes(term) ||
        country.includes(term)
      );
    }

    return true;
  });

  return (
    <AdminShell title="KYC Verification Queue" subtitle="Verify customer compliance uploads, legal identities, and residency records">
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
            Pending Review
            {items.filter(i => i.kyc.status === "pending").length > 0 && (
              <span className="ml-2 bg-gold/15 text-gold text-[10px] font-bold px-2 py-0.5 rounded-full">
                {items.filter(i => i.kyc.status === "pending").length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab("approved")}
            className={cn(
              "px-5 py-3 text-sm font-medium border-b-2 -mb-[2px] transition-colors",
              activeTab === "approved" 
                ? "border-gold text-foreground font-semibold" 
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            Approved
          </button>
          <button
            onClick={() => setActiveTab("rejected")}
            className={cn(
              "px-5 py-3 text-sm font-medium border-b-2 -mb-[2px] transition-colors",
              activeTab === "rejected" 
                ? "border-gold text-foreground font-semibold" 
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            Rejected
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
            All Submissions
          </button>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search user name, email, doc number, or country..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-9 text-sm"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Showing {filteredItems.length} of {items.length} submissions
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
                  <th className="px-5 py-4 font-medium">Applicant</th>
                  <th className="px-5 py-4 font-medium">Country</th>
                  <th className="px-5 py-4 font-medium">Doc Type</th>
                  <th className="px-5 py-4 font-medium">Doc / Tax Number</th>
                  <th className="px-5 py-4 font-medium">Submitted</th>
                  <th className="px-5 py-4 font-medium">Status</th>
                  <th className="px-5 py-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredItems.map((item, idx) => (
                  <motion.tr
                    key={item.kyc.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.02 }}
                    className="hover:bg-secondary/25 transition-colors"
                  >
                    <td className="px-5 py-4">
                      <div className="min-w-[160px]">
                        <p className="font-medium text-foreground">{item.user?.full_name || "Unverified User"}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{item.user?.email || "—"}</p>
                      </div>
                    </td>
                    <td className="px-5 py-4 font-medium text-xs">
                      {getCountry(item.kyc.country_code).name}
                    </td>
                    <td className="px-5 py-4 text-xs capitalize">
                      {item.kyc.document_type.replace("_", " ")}
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-mono text-xs">
                        <p className="font-medium text-foreground">No: {item.kyc.document_number || "—"}</p>
                        {item.kyc.tax_id && (
                          <p className="text-[10px] text-muted-foreground mt-0.5">Tax/SSN: {item.kyc.tax_id}</p>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs text-muted-foreground">
                      {new Date(item.kyc.created_at).toLocaleString()}
                    </td>
                    <td className="px-5 py-4">
                      <Badge
                        variant="outline"
                        className={cn(
                          "uppercase tracking-wider text-[9px] px-1.5 py-0.5",
                          item.kyc.status === "approved" && "border-gold/40 text-gold",
                          item.kyc.status === "pending" && "border-amber-500/40 text-amber-500",
                          item.kyc.status === "rejected" && "border-destructive/40 text-destructive"
                        )}
                      >
                        {item.kyc.status}
                      </Badge>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs hover:border-gold/40"
                        onClick={() => setSelectedSubmission(item)}
                      >
                        {item.kyc.status === "pending" ? "Inspect" : "View"}
                      </Button>
                    </td>
                  </motion.tr>
                ))}
                {filteredItems.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-muted-foreground">
                      No KYC applications found in this category.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* KYC Inspector Drawer (Sheet) */}
        <Sheet open={Boolean(selectedSubmission)} onOpenChange={(open) => { if (!open) setSelectedSubmission(null); }}>
          <SheetContent className="w-full sm:max-w-xl overflow-y-auto bg-card border-l">
            <SheetHeader>
              <SheetTitle>Compliance Document Inspector</SheetTitle>
              <SheetDescription>
                Verify visual documents against metadata registration before making audit decisions.
              </SheetDescription>
            </SheetHeader>

            {selectedSubmission && (
              <div className="mt-8 space-y-8 pb-12">
                {/* Applicant Summary */}
                <section className="space-y-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-gold">Applicant Registration</h3>
                  <div className="grid grid-cols-2 gap-4 rounded-xl border p-4 bg-secondary/15">
                    <div>
                      <p className="text-[10px] uppercase text-muted-foreground">Full Name</p>
                      <p className="text-sm font-medium">{selectedSubmission.user?.full_name || "—"}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-muted-foreground">Email</p>
                      <p className="text-sm font-medium truncate">{selectedSubmission.user?.email || "—"}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-muted-foreground">Doc Type & No.</p>
                      <p className="text-sm font-medium capitalize">
                        {selectedSubmission.kyc.document_type.replace("_", " ")} ({selectedSubmission.kyc.document_number})
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-muted-foreground">Tax Identifier</p>
                      <p className="text-sm font-mono font-medium">{selectedSubmission.kyc.tax_id || "None"}</p>
                    </div>
                  </div>
                </section>

                {/* Uploaded Documents List */}
                <section className="space-y-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-gold">Submitted Documents</h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {/* Front of Doc */}
                    <div className="border rounded-xl p-4 bg-secondary/10 flex flex-col justify-between h-36">
                      <div>
                        <p className="text-xs font-medium">Front of Identity Doc</p>
                        <p className="text-[10px] text-muted-foreground mt-0.5">Passport, ID card or License</p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="w-full text-xs h-8 hover:border-gold/40 flex items-center gap-1.5"
                        onClick={() => handleSignDoc(selectedSubmission.kyc.front_path)}
                        disabled={loadingUrls[selectedSubmission.kyc.front_path]}
                      >
                        {loadingUrls[selectedSubmission.kyc.front_path] ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                        Inspect Image <ExternalLink className="h-3 w-3 ml-0.5" />
                      </Button>
                    </div>

                    {/* Back of Doc */}
                    {selectedSubmission.kyc.back_path && (
                      <div className="border rounded-xl p-4 bg-secondary/10 flex flex-col justify-between h-36">
                        <div>
                          <p className="text-xs font-medium">Back of Identity Doc</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">Required for ID & License backplates</p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          className="w-full text-xs h-8 hover:border-gold/40 flex items-center gap-1.5"
                          onClick={() => handleSignDoc(selectedSubmission.kyc.back_path!)}
                          disabled={loadingUrls[selectedSubmission.kyc.back_path]}
                        >
                          {loadingUrls[selectedSubmission.kyc.back_path] ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Eye className="h-3.5 w-3.5" />
                          )}
                          Inspect Image <ExternalLink className="h-3 w-3 ml-0.5" />
                        </Button>
                      </div>
                    )}

                    {/* Selfie Doc */}
                    <div className="border rounded-xl p-4 bg-secondary/10 flex flex-col justify-between h-36">
                      <div>
                        <p className="text-xs font-medium">Selfie Holding Doc</p>
                        <p className="text-[10px] text-muted-foreground mt-0.5">Live portrait verification</p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="w-full text-xs h-8 hover:border-gold/40 flex items-center gap-1.5"
                        onClick={() => handleSignDoc(selectedSubmission.kyc.selfie_path)}
                        disabled={loadingUrls[selectedSubmission.kyc.selfie_path]}
                      >
                        {loadingUrls[selectedSubmission.kyc.selfie_path] ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                        Inspect Image <ExternalLink className="h-3 w-3 ml-0.5" />
                      </Button>
                    </div>

                    {/* Proof of Address */}
                    {selectedSubmission.kyc.proof_of_address_path && (
                      <div className="border rounded-xl p-4 bg-secondary/10 flex flex-col justify-between h-36">
                        <div>
                          <p className="text-xs font-medium">Proof of Address</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">Utility bill or Statement</p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          className="w-full text-xs h-8 hover:border-gold/40 flex items-center gap-1.5"
                          onClick={() => handleSignDoc(selectedSubmission.kyc.proof_of_address_path!)}
                          disabled={loadingUrls[selectedSubmission.kyc.proof_of_address_path]}
                        >
                          {loadingUrls[selectedSubmission.kyc.proof_of_address_path] ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Eye className="h-3.5 w-3.5" />
                          )}
                          Inspect Image <ExternalLink className="h-3 w-3 ml-0.5" />
                        </Button>
                      </div>
                    )}
                  </div>
                </section>

                {/* Audit Form / Review Actions */}
                {selectedSubmission.kyc.status === "pending" ? (
                  <section className="space-y-4 rounded-xl border p-4 bg-secondary/5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-gold">Compliance Audit Action</h3>
                    <div className="space-y-2">
                      <Label htmlFor="compliance-notes">Verification Notes / Rejection Reason</Label>
                      <Input
                        id="compliance-notes"
                        placeholder="E.g., Match confirmed, or 'Selfie is blurry, please upload high-res'..."
                        value={reviewNote}
                        onChange={(e) => setReviewNote(e.target.value)}
                        className="h-9 text-xs"
                        maxLength={400}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2 mt-4">
                      <Button
                        variant="outline"
                        className="text-destructive border-destructive/25 hover:bg-destructive/10 hover:text-destructive h-9 text-xs"
                        onClick={() => handleReview("rejected")}
                      >
                        Reject Submission
                      </Button>
                      <Button
                        variant="gilt"
                        className="h-9 text-xs"
                        onClick={() => handleReview("approved")}
                      >
                        Approve Compliance
                      </Button>
                    </div>
                  </section>
                ) : (
                  <section className="space-y-2 rounded-xl border p-4">
                    <p className="text-xs font-semibold text-gold uppercase tracking-wider">Compliance Review Log</p>
                    <div className="mt-2 text-xs space-y-1.5">
                      <p><span className="text-muted-foreground">Decision:</span> <span className="font-semibold capitalize text-foreground">{selectedSubmission.kyc.status}</span></p>
                      {selectedSubmission.kyc.review_notes && (
                        <p><span className="text-muted-foreground">Compliance Notes:</span> <span className="text-foreground">{selectedSubmission.kyc.review_notes}</span></p>
                      )}
                      <p><span className="text-muted-foreground">Reviewed On:</span> <span>{new Date(selectedSubmission.kyc.updated_at).toLocaleString()}</span></p>
                    </div>
                  </section>
                )}
              </div>
            )}
          </SheetContent>
        </Sheet>
      </div>
    </AdminShell>
  );
}
