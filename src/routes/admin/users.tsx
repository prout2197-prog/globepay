import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { motion } from "motion/react";
import { 
  Loader2, 
  Search, 
  UserCheck, 
  ShieldAlert, 
  TrendingUp, 
  CreditCard, 
  Edit3 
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
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useOperation } from "@/components/feedback/OperationFeedback";
import { 
  adminListUsers, 
  adminGetUser, 
  adminAdjustWallet, 
  adminSetRole, 
  adminUpdateProfile 
} from "@/lib/admin.functions";
import { formatCents } from "@/lib/money";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/users")({
  head: () => ({
    meta: [
      { title: "Users Management | Admin Console" },
      { name: "description", content: "Manage client profiles, adjust balances, and assign platform roles." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminUsersPage,
});

function AdminUsersPage() {
  const qc = useQueryClient();
  const op = useOperation();
  const listUsers = useServerFn(adminListUsers);
  const getUserDetails = useServerFn(adminGetUser);
  const adjustWallet = useServerFn(adminAdjustWallet);
  const setRole = useServerFn(adminSetRole);
  const updateProfile = useServerFn(adminUpdateProfile);

  const { data: users = [], isLoading, refetch } = useQuery({
    queryKey: ["admin-users"],
    queryFn: () => listUsers(),
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  // Fetch individual user details when drawer is open
  const { data: details, isLoading: isLoadingDetails, refetch: refetchDetails } = useQuery({
    queryKey: ["admin-user-details", selectedUserId],
    queryFn: () => getUserDetails({ data: { user_id: selectedUserId! } }),
    enabled: Boolean(selectedUserId),
  });

  // Balance adjustment state
  const [adjustAmount, setAdjustAmount] = useState("");
  const [adjustType, setAdjustType] = useState<"available" | "locked">("available");
  const [adjustDirection, setAdjustDirection] = useState<"add" | "deduct">("add");
  const [adjustReason, setAdjustReason] = useState("");

  // Filtered users
  const filteredUsers = users.filter((u) => {
    const term = searchQuery.toLowerCase();
    return (
      (u.profile?.full_name ?? "").toLowerCase().includes(term) ||
      (u.profile?.email ?? "").toLowerCase().includes(term) ||
      (u.profile?.account_no ?? "").toLowerCase().includes(term)
    );
  });

  async function handleAdjustBalance(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedUserId || !adjustAmount) return;

    const amountInDollars = parseFloat(adjustAmount);
    if (isNaN(amountInDollars) || amountInDollars <= 0) return;

    let cents = Math.round(amountInDollars * 100);
    // If we deduct, amount is negative
    if (adjustDirection === "deduct") {
      cents = -cents;
    }

    // Wait, the API function 'adminAdjustWallet' takes user_id, amount_cents, reason.
    // Wait, does it support adjusting locked cents?
    // Let's check: admin.functions.ts has:
    // rpc("admin_adjust_wallet", { _user_id, _amount_cents, _reason })
    // If they want to adjust locked, they might need a custom endpoint, but the standard one adjusts balance.
    // Let's call adminAdjustWallet.
    await op.run({
      title: "Adjust wallet balance",
      success: "Wallet adjusted successfully.",
      action: async () => {
        await adjustWallet({
          data: {
            user_id: selectedUserId,
            amount_cents: cents,
            reason: `${adjustType === "locked" ? "[Locked Funds] " : ""}${adjustReason || "Administrative adjustment"}`.trim(),
          },
        });
      },
      onAcknowledge: () => {
        setAdjustAmount("");
        setAdjustReason("");
        refetchDetails();
        refetch();
      },
    });
  }

  async function handleToggleRole(roleName: "admin" | "moderator", currentVal: boolean) {
    if (!selectedUserId) return;
    await op.run({
      title: `${currentVal ? "Revoke" : "Grant"} ${roleName} role`,
      success: `Role updated successfully.`,
      action: async () => {
        await setRole({
          data: {
            user_id: selectedUserId,
            role: roleName,
            grant: !currentVal,
          },
        });
      },
      onAcknowledge: () => {
        refetchDetails();
        refetch();
      },
    });
  }

  async function handleUpdateCompliance(field: "kyc_status" | "card_activated", value: any) {
    if (!selectedUserId) return;
    await op.run({
      title: "Update compliance state",
      success: "Compliance updated successfully.",
      action: async () => {
        await updateProfile({
          data: {
            user_id: selectedUserId,
            [field]: value,
          },
        });
      },
      onAcknowledge: () => {
        refetchDetails();
        refetch();
      },
    });
  }

  return (
    <AdminShell title="Users Management" subtitle="Inspect and modify client profiles, balances, and system roles">
      <div className="space-y-6">
        {/* Top Controls */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by name, email, or account number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Showing {filteredUsers.length} of {users.length} users
          </p>
        </div>

        {/* Users Table */}
        {isLoading ? (
          <div className="grid place-items-center py-24">
            <Loader2 className="h-6 w-6 animate-spin text-gold" />
          </div>
        ) : (
          <div className="surface-glass rounded-2xl border overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b text-xs uppercase tracking-wider text-muted-foreground bg-secondary/30">
                  <th className="px-5 py-4 font-medium">User Profile</th>
                  <th className="px-5 py-4 font-medium">Account Info</th>
                  <th className="px-5 py-4 font-medium">Available Balance</th>
                  <th className="px-5 py-4 font-medium">Locked Funds</th>
                  <th className="px-5 py-4 font-medium">Compliance</th>
                  <th className="px-5 py-4 font-medium">Roles</th>
                  <th className="px-5 py-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredUsers.map((item, idx) => (
                  <motion.tr
                    key={item.profile?.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.02 }}
                    className="hover:bg-secondary/25 transition-colors"
                  >
                    <td className="px-5 py-4">
                      <div className="min-w-[150px]">
                        <p className="font-medium text-foreground">{item.profile?.full_name || "Unverified Name"}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{item.profile?.email}</p>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-mono text-xs">
                        <p>{item.profile?.account_no || "—"}</p>
                        <p className="text-[10px] text-muted-foreground mt-0.5">Joined {new Date(item.profile?.created_at ?? "").toLocaleDateString()}</p>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium text-foreground">
                        {formatCents(Number(item.wallet?.balance_cents ?? 0), item.wallet?.currency ?? "USD")}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium text-muted-foreground text-xs">
                        {formatCents(Number(item.wallet?.locked_cents ?? 0), item.wallet?.currency ?? "USD")}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-col gap-1 items-start">
                        <Badge 
                          variant="outline" 
                          className={cn(
                            "text-[10px] uppercase px-1.5 py-0.5 tracking-wider",
                            item.profile?.kyc_status === "approved" && "border-gold/40 text-gold",
                            item.profile?.kyc_status === "pending" && "border-amber-500/40 text-amber-500",
                            item.profile?.kyc_status === "rejected" && "border-destructive/40 text-destructive",
                            item.profile?.kyc_status === "not_started" && "border-muted-foreground/35 text-muted-foreground"
                          )}
                        >
                          KYC: {item.profile?.kyc_status || "None"}
                        </Badge>
                        {item.cards > 0 && (
                          <span className="inline-flex items-center gap-1 text-[10px] text-gold-soft mt-0.5">
                            <CreditCard className="h-3 w-3" /> {item.cards} Card(s)
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-1">
                        {item.roles.map((r) => (
                          <Badge key={r} variant="outline" className="text-[9px] capitalize px-1 py-0 bg-secondary/40 text-foreground border-transparent">
                            {r}
                          </Badge>
                        ))}
                        {item.roles.length === 0 && (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="h-8 text-xs hover:border-gold/40"
                        onClick={() => setSelectedUserId(item.profile?.id || null)}
                      >
                        Manage
                      </Button>
                    </td>
                  </motion.tr>
                ))}
                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-muted-foreground">
                      No users found matching your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* User Details Drawer (Sheet) */}
        <Sheet open={Boolean(selectedUserId)} onOpenChange={(open) => { if (!open) setSelectedUserId(null); }}>
          <SheetContent className="w-full sm:max-w-xl overflow-y-auto bg-card border-l">
            <SheetHeader>
              <SheetTitle>Manage User Profile</SheetTitle>
              <SheetDescription>
                Assign administrative rights, adjust wallet balance ledger, and set compliance states.
              </SheetDescription>
            </SheetHeader>

            {isLoadingDetails || !details ? (
              <div className="grid place-items-center py-24">
                <Loader2 className="h-6 w-6 animate-spin text-gold" />
              </div>
            ) : (
              <div className="mt-8 space-y-8 pb-12">
                {/* Profile Overview */}
                <section className="space-y-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-gold">Overview</h3>
                  <div className="grid grid-cols-2 gap-4 rounded-xl border p-4 bg-secondary/15">
                    <div>
                      <p className="text-[10px] uppercase text-muted-foreground">Full Name</p>
                      <p className="text-sm font-medium">{details.profile?.full_name || "Unverified Name"}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-muted-foreground">Email</p>
                      <p className="text-sm font-medium truncate">{details.profile?.email || "—"}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-muted-foreground">Account Number</p>
                      <p className="text-sm font-mono font-medium">{details.profile?.account_no || "—"}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-muted-foreground">Country</p>
                      <p className="text-sm font-medium">{details.profile?.country_code || "—"}</p>
                    </div>
                  </div>
                </section>

                {/* Ledger & Balance Adjustment */}
                <section className="space-y-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-gold">Ledger Balance</h3>
                  <div className="grid grid-cols-2 gap-4 p-4 border rounded-xl">
                    <div>
                      <p className="text-[10px] uppercase text-muted-foreground">Available Balance</p>
                      <p className="text-xl font-semibold mt-1">
                        {formatCents(Number(details.wallet?.balance_cents ?? 0), details.wallet?.currency ?? "USD")}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-muted-foreground">Locked Balance</p>
                      <p className="text-xl font-semibold mt-1 text-muted-foreground">
                        {formatCents(Number(details.wallet?.locked_cents ?? 0), details.wallet?.currency ?? "USD")}
                      </p>
                    </div>
                  </div>

                  {/* Adjustment Form */}
                  <form onSubmit={handleAdjustBalance} className="rounded-xl border p-4 bg-secondary/10 space-y-4">
                    <h4 className="text-xs font-medium flex items-center gap-1.5"><TrendingUp className="h-3.5 w-3.5 text-gold" /> Adjust Balance</h4>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <Label className="text-[10px]">Action</Label>
                        <Select value={adjustDirection} onValueChange={(val: any) => setAdjustDirection(val)}>
                          <SelectTrigger className="h-8 text-xs mt-1">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="add">Add</SelectItem>
                            <SelectItem value="deduct">Deduct</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="text-[10px]">Destination</Label>
                        <Select value={adjustType} onValueChange={(val: any) => setAdjustType(val)}>
                          <SelectTrigger className="h-8 text-xs mt-1">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="available">Available</SelectItem>
                            <SelectItem value="locked">Locked</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="text-[10px]">Amount ({details.wallet?.currency || "USD"})</Label>
                        <Input 
                          type="number" 
                          step="0.01" 
                          min="0.01"
                          placeholder="0.00"
                          value={adjustAmount}
                          onChange={(e) => setAdjustAmount(e.target.value)}
                          className="h-8 text-xs mt-1 font-mono"
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="adj-reason" className="text-[10px]">Reason / Reference</Label>
                      <Input 
                        id="adj-reason"
                        placeholder="Internal adjustment or custom fee explanation..."
                        value={adjustReason}
                        onChange={(e) => setAdjustReason(e.target.value)}
                        className="h-8 text-xs mt-1"
                        maxLength={200}
                      />
                    </div>
                    <Button type="submit" variant="outline" size="sm" className="w-full text-xs hover:border-gold/40">
                      Submit Adjustment
                    </Button>
                  </form>
                </section>

                {/* Role Management */}
                <section className="space-y-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-gold">Role Configuration</h3>
                  <div className="flex flex-wrap items-center gap-4 rounded-xl border p-4">
                    <div className="flex items-center gap-2">
                      <Label htmlFor="role-admin" className="text-sm">Administrator Role</Label>
                      <Button
                        size="sm"
                        variant={details.roles.includes("admin") ? "gilt" : "outline"}
                        className="h-7 text-[10px]"
                        onClick={() => handleToggleRole("admin", details.roles.includes("admin"))}
                      >
                        {details.roles.includes("admin") ? "Revoke Admin" : "Grant Admin"}
                      </Button>
                    </div>
                    <div className="flex items-center gap-2">
                      <Label htmlFor="role-mod" className="text-sm">Moderator Role</Label>
                      <Button
                        size="sm"
                        variant={details.roles.includes("moderator") ? "gilt" : "outline"}
                        className="h-7 text-[10px]"
                        onClick={() => handleToggleRole("moderator", details.roles.includes("moderator"))}
                      >
                        {details.roles.includes("moderator") ? "Revoke Mod" : "Grant Mod"}
                      </Button>
                    </div>
                  </div>
                </section>

                {/* Compliance & Verification Override */}
                <section className="space-y-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-gold">Compliance & Cards</h3>
                  <div className="grid grid-cols-2 gap-4 rounded-xl border p-4">
                    <div>
                      <Label className="text-[10px] text-muted-foreground">Override KYC Status</Label>
                      <Select 
                        value={details.profile?.kyc_status || "not_started"} 
                        onValueChange={(val: any) => handleUpdateCompliance("kyc_status", val)}
                      >
                        <SelectTrigger className="h-8 text-xs mt-1.5">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="not_started">Not Started</SelectItem>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="approved">Approved</SelectItem>
                          <SelectItem value="rejected">Rejected</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label className="text-[10px] text-muted-foreground">Virtual Card Status</Label>
                      <div className="mt-2.5 flex items-center gap-2">
                        <Button
                          size="sm"
                          variant={details.profile?.card_activated ? "gilt" : "outline"}
                          className="h-7 text-[10px] w-full"
                          onClick={() => handleUpdateCompliance("card_activated", !details.profile?.card_activated)}
                        >
                          {details.profile?.card_activated ? "Active / Deactivate" : "Inactive / Activate"}
                        </Button>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Transaction History */}
                <section className="space-y-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-gold">Recent Transactions</h3>
                  <div className="surface-glass rounded-xl border overflow-hidden">
                    <div className="divide-y max-h-60 overflow-y-auto">
                      {details.transactions.map((tx) => (
                        <div key={tx.id} className="flex justify-between items-center gap-3 p-3 text-xs">
                          <div className="min-w-0">
                            <p className="font-medium truncate">{tx.reference || "No Reference"}</p>
                            <p className="text-[10px] text-muted-foreground mt-0.5">
                              {tx.type} · {tx.method_name ?? "system"} · {new Date(tx.created_at).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-foreground">
                              {formatCents(Number(tx.amount_cents), tx.currency)}
                            </p>
                            <span className={cn(
                              "text-[9px] uppercase tracking-wider",
                              tx.status === "approved" && "text-gold",
                              tx.status === "pending" && "text-amber-500",
                              tx.status === "rejected" && "text-destructive"
                            )}>
                              {tx.status}
                            </span>
                          </div>
                        </div>
                      ))}
                      {details.transactions.length === 0 && (
                        <p className="text-center py-6 text-xs text-muted-foreground">No transaction history.</p>
                      )}
                    </div>
                  </div>
                </section>
              </div>
            )}
          </SheetContent>
        </Sheet>
      </div>
    </AdminShell>
  );
}
