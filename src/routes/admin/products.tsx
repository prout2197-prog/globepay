import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { motion } from "motion/react";
import { 
  Loader2, 
  Plus, 
  Edit3, 
  Check, 
  Cpu, 
  CreditCard, 
  Settings2, 
  PlusCircle, 
  MinusCircle, 
  ChevronRight 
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
import { 
  adminListCardProducts, 
  adminSaveCardProduct, 
  adminListMiningPlans, 
  adminSaveMiningPlan 
} from "@/lib/admin.functions";
import { formatCents } from "@/lib/money";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/products")({
  head: () => ({
    meta: [
      { title: "Products Catalog | Admin Console" },
      { name: "description", content: "Manage issuing virtual cards, limits, tiers, and cryptocurrency mining plans." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminProductsPage,
});

type CardProductForm = {
  id?: string;
  code: string;
  name: string;
  tier: string;
  scheme: string;
  price_cents: number;
  monthly_fee_cents: number;
  daily_limit_cents: number;
  monthly_limit_cents: number;
  features: string[];
  is_active: boolean;
  sort_order: number;
};

type MiningPlanForm = {
  id?: string;
  code: string;
  name: string;
  price_cents: number;
  daily_return_cents: number;
  hash_rate: string;
  duration_days: number;
  features: string[];
  is_active: boolean;
  sort_order: number;
};

const EMPTY_CARD_PRODUCT: CardProductForm = {
  code: "",
  name: "",
  tier: "gold",
  scheme: "visa",
  price_cents: 1000,
  monthly_fee_cents: 200,
  daily_limit_cents: 500000,
  monthly_limit_cents: 2000000,
  features: ["Instant approval", "International payments", "Secure storage API"],
  is_active: true,
  sort_order: 10,
};

const EMPTY_MINING_PLAN: MiningPlanForm = {
  code: "",
  name: "",
  price_cents: 10000,
  daily_return_cents: 200,
  hash_rate: "15 TH/s",
  duration_days: 90,
  features: ["Daily payouts", "High-efficiency rig sharing", "Full power maintenance"],
  is_active: true,
  sort_order: 10,
};

type ActiveTab = "cards" | "mining";

function AdminProductsPage() {
  const qc = useQueryClient();
  const op = useOperation();
  const listCardProducts = useServerFn(adminListCardProducts);
  const saveCardProduct = useServerFn(adminSaveCardProduct);
  const listMiningPlans = useServerFn(adminListMiningPlans);
  const saveMiningPlan = useServerFn(adminSaveMiningPlan);

  const [activeTab, setActiveTab] = useState<ActiveTab>("cards");

  // Queries
  const cardsQuery = useQuery({
    queryKey: ["admin-card-products"],
    queryFn: () => listCardProducts(),
  });

  const miningQuery = useQuery({
    queryKey: ["admin-mining-plans"],
    queryFn: () => listMiningPlans(),
  });

  // Editor states
  const [editingCard, setEditingCard] = useState<CardProductForm | null>(null);
  const [editingMining, setEditingMining] = useState<MiningPlanForm | null>(null);

  // Features list item builder
  const [newFeature, setNewFeature] = useState("");

  async function handleSaveCard(e: React.FormEvent) {
    e.preventDefault();
    if (!editingCard) return;

    await op.run({
      title: editingCard.id ? "Update Card Product" : "Create Card Product",
      success: "Card product saved successfully.",
      action: async () => {
        await saveCardProduct(editingCard as any);
      },
      onAcknowledge: () => {
        setEditingCard(null);
        cardsQuery.refetch();
      },
    });
  }

  async function handleSaveMining(e: React.FormEvent) {
    e.preventDefault();
    if (!editingMining) return;

    await op.run({
      title: editingMining.id ? "Update Mining Plan" : "Create Mining Plan",
      success: "Mining plan saved successfully.",
      action: async () => {
        await saveMiningPlan(editingMining as any);
      },
      onAcknowledge: () => {
        setEditingMining(null);
        miningQuery.refetch();
      },
    });
  }

  function addFeature(type: "card" | "mining") {
    if (!newFeature.trim()) return;

    if (type === "card" && editingCard) {
      setEditingCard(p => ({
        ...p!,
        features: [...p!.features, newFeature.trim()]
      }));
    } else if (type === "mining" && editingMining) {
      setEditingMining(p => ({
        ...p!,
        features: [...p!.features, newFeature.trim()]
      }));
    }
    setNewFeature("");
  }

  function removeFeature(type: "card" | "mining", index: number) {
    if (type === "card" && editingCard) {
      const copy = [...editingCard.features];
      copy.splice(index, 1);
      setEditingCard(p => ({ ...p!, features: copy }));
    } else if (type === "mining" && editingMining) {
      const copy = [...editingMining.features];
      copy.splice(index, 1);
      setEditingMining(p => ({ ...p!, features: copy }));
    }
  }

  return (
    <AdminShell
      title="Products Catalog"
      subtitle="Modify virtual debit cards and high-yield mining pools active on the platform"
      actions={
        activeTab === "cards" ? (
          <Button 
            size="sm" 
            variant="gilt" 
            onClick={() => setEditingCard(EMPTY_CARD_PRODUCT)}
            className="flex items-center gap-1.5"
          >
            <Plus className="h-4 w-4" /> Add Card Tier
          </Button>
        ) : (
          <Button 
            size="sm" 
            variant="gilt" 
            onClick={() => setEditingMining(EMPTY_MINING_PLAN)}
            className="flex items-center gap-1.5"
          >
            <Plus className="h-4 w-4" /> Add Mining Plan
          </Button>
        )
      }
    >
      <div className="space-y-6">
        {/* Section Tabs */}
        <div className="flex border-b border-border/80">
          <button
            onClick={() => setActiveTab("cards")}
            className={cn(
              "px-5 py-3 text-sm font-medium border-b-2 -mb-[2px] transition-colors flex items-center gap-2",
              activeTab === "cards" 
                ? "border-gold text-foreground font-semibold" 
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            <CreditCard className="h-4 w-4" /> Virtual Cards
          </button>
          <button
            onClick={() => setActiveTab("mining")}
            className={cn(
              "px-5 py-3 text-sm font-medium border-b-2 -mb-[2px] transition-colors flex items-center gap-2",
              activeTab === "mining" 
                ? "border-gold text-foreground font-semibold" 
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            <Cpu className="h-4 w-4" /> Mining Plans
          </button>
        </div>

        {/* Cards Tab Content */}
        {activeTab === "cards" && (
          <div>
            {cardsQuery.isLoading ? (
              <div className="grid place-items-center py-24">
                <Loader2 className="h-6 w-6 animate-spin text-gold" />
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {cardsQuery.data?.map((c) => (
                  <motion.div
                    key={c.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn(
                      "surface-glass rounded-2xl border p-5 flex flex-col justify-between space-y-4",
                      !c.is_active && "opacity-60"
                    )}
                  >
                    <div>
                      <div className="flex justify-between items-start gap-2">
                        <Badge variant="outline" className="text-[9px] uppercase tracking-wider font-bold">
                          {c.scheme} · {c.tier}
                        </Badge>
                        <Badge variant="outline" className={cn(
                          "text-[9px] tracking-wider font-bold",
                          c.is_active ? "border-gold/45 text-gold" : "border-muted-foreground/30 text-muted-foreground"
                        )}>
                          {c.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </div>

                      <h3 className="mt-3 text-base font-semibold text-foreground tracking-tight">{c.name}</h3>
                      <p className="text-xs text-muted-foreground font-mono mt-0.5">Code: {c.code}</p>

                      <div className="mt-3 text-2xl font-semibold tracking-tight text-foreground">
                        {formatCents(c.price_cents)}
                        <span className="text-xs text-muted-foreground font-normal"> setup fee</span>
                      </div>

                      <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
                        {c.features.map((f, i) => (
                          <li key={i} className="flex items-center gap-1.5">
                            <ChevronRight className="h-3 w-3 text-gold" /> {f}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-3 border-t divide-y text-xs text-muted-foreground space-y-2">
                      <div className="flex justify-between pt-2">
                        <span>Monthly fee:</span>
                        <span className="text-foreground font-medium">{formatCents(c.monthly_fee_cents)}</span>
                      </div>
                      <div className="flex justify-between pt-2">
                        <span>Daily Limit:</span>
                        <span className="text-foreground font-medium">{formatCents(c.daily_limit_cents)}</span>
                      </div>
                    </div>

                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full text-xs hover:border-gold/40 mt-2"
                      onClick={() => setEditingCard(c)}
                    >
                      Edit Tier Config
                    </Button>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Mining Tab Content */}
        {activeTab === "mining" && (
          <div>
            {miningQuery.isLoading ? (
              <div className="grid place-items-center py-24">
                <Loader2 className="h-6 w-6 animate-spin text-gold" />
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {miningQuery.data?.map((m) => (
                  <motion.div
                    key={m.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn(
                      "surface-glass rounded-2xl border p-5 flex flex-col justify-between space-y-4",
                      !m.is_active && "opacity-60"
                    )}
                  >
                    <div>
                      <div className="flex justify-between items-start gap-2">
                        <Badge variant="outline" className="text-[9px] uppercase tracking-wider font-bold">
                          Hashrate: {m.hash_rate}
                        </Badge>
                        <Badge variant="outline" className={cn(
                          "text-[9px] tracking-wider font-bold",
                          m.is_active ? "border-gold/45 text-gold" : "border-muted-foreground/30 text-muted-foreground"
                        )}>
                          {m.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </div>

                      <h3 className="mt-3 text-base font-semibold text-foreground tracking-tight">{m.name}</h3>
                      <p className="text-xs text-muted-foreground font-mono mt-0.5">Code: {m.code}</p>

                      <div className="mt-3 text-2xl font-semibold tracking-tight text-foreground">
                        {formatCents(m.price_cents)}
                        <span className="text-xs text-muted-foreground font-normal"> plan cost</span>
                      </div>

                      <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
                        {m.features.map((f, i) => (
                          <li key={i} className="flex items-center gap-1.5">
                            <ChevronRight className="h-3 w-3 text-gold" /> {f}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-3 border-t divide-y text-xs text-muted-foreground space-y-2">
                      <div className="flex justify-between pt-2">
                        <span>Daily Return:</span>
                        <span className="text-gold font-medium">{formatCents(m.daily_return_cents)} / day</span>
                      </div>
                      <div className="flex justify-between pt-2">
                        <span>Duration:</span>
                        <span className="text-foreground font-medium">{m.duration_days} days</span>
                      </div>
                    </div>

                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full text-xs hover:border-gold/40 mt-2"
                      onClick={() => setEditingMining(m)}
                    >
                      Edit Pool Config
                    </Button>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Card Product Form Sheet */}
        <Sheet open={Boolean(editingCard)} onOpenChange={(open) => { if (!open) setEditingCard(null); }}>
          <SheetContent className="w-full sm:max-w-2xl overflow-y-auto bg-card border-l">
            <SheetHeader>
              <SheetTitle>{editingCard?.id ? "Edit Card Tier" : "Create Card Tier"}</SheetTitle>
              <SheetDescription>
                Configure setups fees, monthly subscription rates, card schemas, and limits.
              </SheetDescription>
            </SheetHeader>

            {editingCard && (
              <form onSubmit={handleSaveCard} className="mt-8 space-y-6 pb-16">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="c-name">Product Name</Label>
                    <Input
                      id="c-name"
                      placeholder="E.g., Emerald Platinum Premium"
                      value={editingCard.name}
                      onChange={(e) => setEditingCard(p => ({ ...p!, name: e.target.value }))}
                      className="mt-1"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="c-code">Product Code (Unique ID)</Label>
                    <Input
                      id="c-code"
                      placeholder="E.g., visa_gold, mastercard_elite"
                      value={editingCard.code}
                      onChange={(e) => setEditingCard(p => ({ ...p!, code: e.target.value.toLowerCase().trim().replace(/\s+/g, "_") }))}
                      className="mt-1 font-mono text-xs"
                      required
                      disabled={Boolean(editingCard.id)}
                    />
                  </div>

                  <div>
                    <Label>Card Tier</Label>
                    <Input
                      placeholder="E.g., gold, platinum, black"
                      value={editingCard.tier}
                      onChange={(e) => setEditingCard(p => ({ ...p!, tier: e.target.value.toLowerCase().trim() }))}
                      className="mt-1"
                      required
                    />
                  </div>

                  <div>
                    <Label>Card Scheme Network</Label>
                    <Select 
                      value={editingCard.scheme} 
                      onValueChange={(val) => setEditingCard(p => ({ ...p!, scheme: val }))}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="visa">Visa Network</SelectItem>
                        <SelectItem value="mastercard">Mastercard Network</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Card Limits & Pricing */}
                <div className="grid gap-4 sm:grid-cols-2 p-4 border rounded-xl bg-secondary/5">
                  <div>
                    <Label htmlFor="c-price">Setup Fee ($)</Label>
                    <Input
                      id="c-price"
                      type="number"
                      value={editingCard.price_cents / 100}
                      onChange={(e) => setEditingCard(p => ({ ...p!, price_cents: Math.round(parseFloat(e.target.value) * 100) || 0 }))}
                      className="mt-1 font-mono text-xs"
                      required
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="c-monthly">Monthly Service Fee ($)</Label>
                    <Input
                      id="c-monthly"
                      type="number"
                      value={editingCard.monthly_fee_cents / 100}
                      onChange={(e) => setEditingCard(p => ({ ...p!, monthly_fee_cents: Math.round(parseFloat(e.target.value) * 100) || 0 }))}
                      className="mt-1 font-mono text-xs"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="c-daily">Daily Spend Limit ($)</Label>
                    <Input
                      id="c-daily"
                      type="number"
                      value={editingCard.daily_limit_cents / 100}
                      onChange={(e) => setEditingCard(p => ({ ...p!, daily_limit_cents: Math.round(parseFloat(e.target.value) * 100) || 0 }))}
                      className="mt-1 font-mono text-xs"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="c-monthlylimit">Monthly Spend Limit ($)</Label>
                    <Input
                      id="c-monthlylimit"
                      type="number"
                      value={editingCard.monthly_limit_cents / 100}
                      onChange={(e) => setEditingCard(p => ({ ...p!, monthly_limit_cents: Math.round(parseFloat(e.target.value) * 100) || 0 }))}
                      className="mt-1 font-mono text-xs"
                      required
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="c-sort">Sort Order Index</Label>
                    <Input
                      id="c-sort"
                      type="number"
                      value={editingCard.sort_order}
                      onChange={(e) => setEditingCard(p => ({ ...p!, sort_order: parseInt(e.target.value) || 0 }))}
                      className="mt-1 font-mono text-xs"
                      required
                    />
                  </div>
                  <div>
                    <Label>Active Catalog Status</Label>
                    <div className="mt-2.5 flex items-center">
                      <input
                        type="checkbox"
                        id="c-active"
                        checked={editingCard.is_active}
                        onChange={(e) => setEditingCard(p => ({ ...p!, is_active: e.target.checked }))}
                        className="h-4 w-4 rounded border-gray-300 text-gold focus:ring-gold bg-black/20"
                      />
                      <label htmlFor="c-active" className="ml-2 text-sm text-foreground">
                        Show to Clients
                      </label>
                    </div>
                  </div>
                </div>

                {/* Features Builder */}
                <div className="border rounded-xl p-4 space-y-4">
                  <h4 className="text-xs font-semibold uppercase text-gold">Feature Details Checklist</h4>
                  
                  <div className="space-y-1.5">
                    {editingCard.features.map((feat, idx) => (
                      <div key={idx} className="flex justify-between items-center gap-2 p-2 bg-secondary/15 rounded-lg border text-xs">
                        <span>{feat}</span>
                        <Button 
                          type="button" 
                          variant="ghost" 
                          size="sm" 
                          className="h-6 text-destructive hover:bg-destructive/10"
                          onClick={() => removeFeature("card", idx)}
                        >
                          <MinusCircle className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <Input
                      placeholder="Add card benefit (e.g. Free wire receipts)..."
                      value={newFeature}
                      onChange={(e) => setNewFeature(e.target.value)}
                      className="h-8 text-xs flex-1"
                    />
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="sm" 
                      className="h-8 text-xs"
                      onClick={() => addFeature("card")}
                    >
                      <PlusCircle className="h-4 w-4 mr-1" /> Add
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full text-xs h-9"
                    onClick={() => setEditingCard(null)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="gilt"
                    className="w-full text-xs h-9"
                  >
                    Save Card Product
                  </Button>
                </div>
              </form>
            )}
          </SheetContent>
        </Sheet>

        {/* Mining Plan Form Sheet */}
        <Sheet open={Boolean(editingMining)} onOpenChange={(open) => { if (!open) setEditingMining(null); }}>
          <SheetContent className="w-full sm:max-w-2xl overflow-y-auto bg-card border-l">
            <SheetHeader>
              <SheetTitle>{editingMining?.id ? "Edit Mining Pool Plan" : "Create Mining Pool Plan"}</SheetTitle>
              <SheetDescription>
                Configure hardware contract parameters, hashrates, and daily yield rates.
              </SheetDescription>
            </SheetHeader>

            {editingMining && (
              <form onSubmit={handleSaveMining} className="mt-8 space-y-6 pb-16">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="m-name">Plan Name</Label>
                    <Input
                      id="m-name"
                      placeholder="E.g., Bitcoin Antminer Pro Pool"
                      value={editingMining.name}
                      onChange={(e) => setEditingMining(p => ({ ...p!, name: e.target.value }))}
                      className="mt-1"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="m-code">Plan Code (Unique ID)</Label>
                    <Input
                      id="m-code"
                      placeholder="E.g., btc_antminer_s19, eth_rig_standard"
                      value={editingMining.code}
                      onChange={(e) => setEditingMining(p => ({ ...p!, code: e.target.value.toLowerCase().trim().replace(/\s+/g, "_") }))}
                      className="mt-1 font-mono text-xs"
                      required
                      disabled={Boolean(editingMining.id)}
                    />
                  </div>

                  <div>
                    <Label htmlFor="m-hash">Rig Hashrate Power</Label>
                    <Input
                      id="m-hash"
                      placeholder="E.g., 95 TH/s, 450 MH/s"
                      value={editingMining.hash_rate}
                      onChange={(e) => setEditingMining(p => ({ ...p!, hash_rate: e.target.value.trim() }))}
                      className="mt-1 font-mono text-xs"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="m-days">Rig Contract Duration (Days)</Label>
                    <Input
                      id="m-days"
                      type="number"
                      min="1"
                      value={editingMining.duration_days}
                      onChange={(e) => setEditingMining(p => ({ ...p!, duration_days: parseInt(e.target.value) || 0 }))}
                      className="mt-1 font-mono text-xs"
                      required
                    />
                  </div>
                </div>

                {/* Pricing & Return rates */}
                <div className="grid gap-4 sm:grid-cols-2 p-4 border rounded-xl bg-secondary/5">
                  <div>
                    <Label htmlFor="m-price">Entry Purchase Cost ($)</Label>
                    <Input
                      id="m-price"
                      type="number"
                      value={editingMining.price_cents / 100}
                      onChange={(e) => setEditingMining(p => ({ ...p!, price_cents: Math.round(parseFloat(e.target.value) * 100) || 0 }))}
                      className="mt-1 font-mono text-xs"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="m-return">Daily Return Yield ($ / day)</Label>
                    <Input
                      id="m-return"
                      type="number"
                      step="0.01"
                      value={editingMining.daily_return_cents / 100}
                      onChange={(e) => setEditingMining(p => ({ ...p!, daily_return_cents: Math.round(parseFloat(e.target.value) * 100) || 0 }))}
                      className="mt-1 font-mono text-xs"
                      required
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="m-sort">Sort Order Index</Label>
                    <Input
                      id="m-sort"
                      type="number"
                      value={editingMining.sort_order}
                      onChange={(e) => setEditingMining(p => ({ ...p!, sort_order: parseInt(e.target.value) || 0 }))}
                      className="mt-1 font-mono text-xs"
                      required
                    />
                  </div>
                  <div>
                    <Label>Active Pool Status</Label>
                    <div className="mt-2.5 flex items-center">
                      <input
                        type="checkbox"
                        id="m-active"
                        checked={editingMining.is_active}
                        onChange={(e) => setEditingMining(p => ({ ...p!, is_active: e.target.checked }))}
                        className="h-4 w-4 rounded border-gray-300 text-gold focus:ring-gold bg-black/20"
                      />
                      <label htmlFor="m-active" className="ml-2 text-sm text-foreground">
                        Show to Clients
                      </label>
                    </div>
                  </div>
                </div>

                {/* Features Builder */}
                <div className="border rounded-xl p-4 space-y-4">
                  <h4 className="text-xs font-semibold uppercase text-gold">Pool Benefit Checklist</h4>
                  
                  <div className="space-y-1.5">
                    {editingMining.features.map((feat, idx) => (
                      <div key={idx} className="flex justify-between items-center gap-2 p-2 bg-secondary/15 rounded-lg border text-xs">
                        <span>{feat}</span>
                        <Button 
                          type="button" 
                          variant="ghost" 
                          size="sm" 
                          className="h-6 text-destructive hover:bg-destructive/10"
                          onClick={() => removeFeature("mining", idx)}
                        >
                          <MinusCircle className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <Input
                      placeholder="Add plan detail (e.g. ASIC S19 rigs)..."
                      value={newFeature}
                      onChange={(e) => setNewFeature(e.target.value)}
                      className="h-8 text-xs flex-1"
                    />
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="sm" 
                      className="h-8 text-xs"
                      onClick={() => addFeature("mining")}
                    >
                      <PlusCircle className="h-4 w-4 mr-1" /> Add
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full text-xs h-9"
                    onClick={() => setEditingMining(null)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="gilt"
                    className="w-full text-xs h-9"
                  >
                    Save Mining Plan
                  </Button>
                </div>
              </form>
            )}
          </SheetContent>
        </Sheet>
      </div>
    </AdminShell>
  );
}
