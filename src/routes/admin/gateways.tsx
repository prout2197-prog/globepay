import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { motion } from "motion/react";
import { 
  Loader2, 
  Plus, 
  Trash2, 
  Edit, 
  Check, 
  X, 
  Layers, 
  FileText, 
  Settings2,
  DollarSign 
} from "lucide-react";

import { AdminShell } from "@/components/admin/AdminShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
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
import { adminListGateways, adminSaveGateway, adminDeleteGateway } from "@/lib/admin.functions";
import { formatCents } from "@/lib/money";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/gateways")({
  head: () => ({
    meta: [
      { title: "Payment Gateways | Admin Console" },
      { name: "description", content: "Configure platform deposit and withdrawal gateways, fees, limits, and schemas." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminGatewaysPage,
});

type CustomField = {
  key: string;
  label: string;
  type: "text" | "textarea" | "number" | "date" | "select";
  required?: boolean;
  options?: string[];
  placeholder?: string;
  help?: string;
};

const EMPTY_GATEWAY = {
  kind: "deposit" as const,
  type: "bank" as const,
  code: "",
  name: "",
  description: "",
  instructions: "",
  wallet_address: "",
  qr_image_url: "",
  fields: [] as CustomField[],
  min_cents: 1000, // $10
  max_cents: 1000000, // $10,000
  fee_percent: 0,
  fee_flat_cents: 0,
  processing_time: "Instant",
  is_active: true,
  sort_order: 10,
};

function AdminGatewaysPage() {
  const qc = useQueryClient();
  const op = useOperation();
  const listGateways = useServerFn(listGatewaysFn);
  const saveGateway = useServerFn(adminSaveGateway);
  const deleteGateway = useServerFn(adminDeleteGateway);

  function listGatewaysFn() {
    return adminListGateways();
  }

  const { data: gateways = [], isLoading, refetch } = useQuery({
    queryKey: ["admin-gateways"],
    queryFn: () => listGateways(),
  });

  const [selectedGateway, setSelectedGateway] = useState<typeof gateways[0] | typeof EMPTY_GATEWAY | null>(null);
  
  // Field Editor Temp State
  const [newFieldKey, setNewFieldKey] = useState("");
  const [newFieldLabel, setNewFieldLabel] = useState("");
  const [newFieldType, setNewFieldType] = useState<CustomField["type"]>("text");
  const [newFieldRequired, setNewFieldRequired] = useState(true);
  const [newFieldOptions, setNewFieldOptions] = useState("");

  const isEdit = selectedGateway && "id" in selectedGateway;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedGateway) return;

    await op.run({
      title: isEdit ? "Update gateway channel" : "Create gateway channel",
      success: "Gateway saved successfully.",
      action: async () => {
        await saveGateway(selectedGateway as any);
      },
      onAcknowledge: () => {
        setSelectedGateway(null);
        refetch();
      },
    });
  }

  async function handleDelete(id: string) {
    if (!confirm("Are you sure you want to delete this payment gateway? Clients will no longer see this method.")) return;

    await op.run({
      title: "Delete payment gateway",
      success: "Gateway deleted successfully.",
      action: async () => {
        await deleteGateway({ data: { id } });
      },
      onAcknowledge: () => {
        setSelectedGateway(null);
        refetch();
      },
    });
  }

  // Field helper methods
  function addField() {
    if (!newFieldKey.trim() || !newFieldLabel.trim() || !selectedGateway) return;
    
    const field: CustomField = {
      key: newFieldKey.trim().toLowerCase().replace(/\s+/g, "_"),
      label: newFieldLabel.trim(),
      type: newFieldType,
      required: newFieldRequired,
      placeholder: "",
      help: "",
    };

    if (newFieldType === "select" && newFieldOptions.trim()) {
      field.options = newFieldOptions.split(",").map(o => o.trim());
    }

    setSelectedGateway(prev => {
      if (!prev) return null;
      return {
        ...prev,
        fields: [...(prev.fields as CustomField[] ?? []), field]
      };
    });

    setNewFieldKey("");
    setNewFieldLabel("");
    setNewFieldType("text");
    setNewFieldRequired(true);
    setNewFieldOptions("");
  }

  function removeField(index: number) {
    if (!selectedGateway) return;
    setSelectedGateway(prev => {
      if (!prev) return null;
      const copy = [...(prev.fields as CustomField[])];
      copy.splice(index, 1);
      return {
        ...prev,
        fields: copy
      };
    });
  }

  return (
    <AdminShell 
      title="Payment Gateways" 
      subtitle="Configure deposit/withdrawal routes, fees, transaction thresholds, and receipt forms"
      actions={
        <Button 
          size="sm" 
          variant="gilt" 
          onClick={() => setSelectedGateway(EMPTY_GATEWAY)}
          className="flex items-center gap-1.5"
        >
          <Plus className="h-4 w-4" /> Add Gateway
        </Button>
      }
    >
      <div className="space-y-6">
        {/* Gateways Grid */}
        {isLoading ? (
          <div className="grid place-items-center py-24">
            <Loader2 className="h-6 w-6 animate-spin text-gold" />
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {gateways.map((g) => (
              <motion.div
                key={g.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className={cn(
                  "surface-glass rounded-2xl border p-5 flex flex-col justify-between space-y-4",
                  !g.is_active && "opacity-60"
                )}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <Badge variant="outline" className="capitalize text-[9px] px-1.5 font-bold tracking-wider">
                      {g.kind} · {g.type}
                    </Badge>
                    <Badge 
                      variant="outline"
                      className={cn(
                        "text-[9px] font-bold tracking-wider",
                        g.is_active ? "border-gold/45 text-gold" : "border-muted-foreground/30 text-muted-foreground"
                      )}
                    >
                      {g.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <h3 className="mt-3 text-base font-semibold tracking-tight text-foreground">{g.name}</h3>
                  <p className="text-xs text-muted-foreground font-mono mt-0.5">Code: {g.code}</p>
                  <p className="mt-2 text-xs text-muted-foreground line-clamp-2 h-8 leading-relaxed">
                    {g.description || "No description provided."}
                  </p>
                </div>

                <div className="pt-3 border-t divide-y text-xs text-muted-foreground space-y-2">
                  <div className="flex justify-between pt-2">
                    <span>Limits:</span>
                    <span className="text-foreground font-medium">
                      {formatCents(g.min_cents)} - {formatCents(g.max_cents)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2">
                    <span>Fees:</span>
                    <span className="text-foreground font-medium">
                      {g.fee_percent > 0 ? `${g.fee_percent}%` : ""}
                      {g.fee_percent > 0 && g.fee_flat_cents > 0 ? " + " : ""}
                      {g.fee_flat_cents > 0 ? formatCents(g.fee_flat_cents) : g.fee_percent === 0 ? "Free" : ""}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2">
                    <span>Processing:</span>
                    <span className="text-foreground font-medium">{g.processing_time || "Instant"}</span>
                  </div>
                </div>

                <div className="flex gap-2 mt-4 pt-1">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1 text-xs hover:border-gold/40"
                    onClick={() => setSelectedGateway(g)}
                  >
                    Edit Config
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-xs text-destructive hover:bg-destructive/10"
                    onClick={() => handleDelete(g.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </motion.div>
            ))}

            {gateways.length === 0 && (
              <div className="col-span-full border border-dashed rounded-3xl py-16 text-center text-muted-foreground">
                <Layers className="h-10 w-10 mx-auto text-muted-foreground/60 mb-3" />
                <p>No gateways configured yet.</p>
                <p className="text-xs mt-1">Click "Add Gateway" to set up your first gateway.</p>
              </div>
            )}
          </div>
        )}

        {/* Gateway Form Drawer (Sheet) */}
        <Sheet open={Boolean(selectedGateway)} onOpenChange={(open) => { if (!open) setSelectedGateway(null); }}>
          <SheetContent className="w-full sm:max-w-2xl overflow-y-auto bg-card border-l">
            <SheetHeader>
              <SheetTitle>{isEdit ? "Edit Payment Gateway" : "Create Payment Gateway"}</SheetTitle>
              <SheetDescription>
                Configure the route, limits, and fields for client-submitted wire receipts.
              </SheetDescription>
            </SheetHeader>

            {selectedGateway && (
              <form onSubmit={handleSave} className="mt-8 space-y-6 pb-16">
                {/* Basic Fields */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="gate-name">Display Name</Label>
                    <Input
                      id="gate-name"
                      placeholder="E.g., Bank Wire Transfer, USDT TRC20"
                      value={selectedGateway.name}
                      onChange={(e) => setSelectedGateway(p => ({ ...p!, name: e.target.value }))}
                      className="mt-1"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="gate-code">Gateway Code (Unique identifier)</Label>
                    <Input
                      id="gate-code"
                      placeholder="E.g., bank_wire, usdt_trc20"
                      value={selectedGateway.code}
                      onChange={(e) => setSelectedGateway(p => ({ ...p!, code: e.target.value.toLowerCase().trim().replace(/\s+/g, "_") }))}
                      className="mt-1 font-mono text-xs"
                      required
                      disabled={isEdit}
                    />
                  </div>

                  <div>
                    <Label>Transaction Kind</Label>
                    <Select 
                      value={selectedGateway.kind} 
                      onValueChange={(val: any) => setSelectedGateway(p => ({ ...p!, kind: val }))}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="deposit">Deposit (Inward funding)</SelectItem>
                        <SelectItem value="withdrawal">Withdrawal (Outward payout)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Gateway Channel Type</Label>
                    <Select 
                      value={selectedGateway.type} 
                      onValueChange={(val: any) => setSelectedGateway(p => ({ ...p!, type: val }))}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="bank">Bank Transfer</SelectItem>
                        <SelectItem value="crypto">Cryptocurrency</SelectItem>
                        <SelectItem value="ewallet">E-wallet</SelectItem>
                        <SelectItem value="other">Other Channel</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Description and Instructions */}
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="gate-desc">Short Description (Displays in choice list)</Label>
                    <Input
                      id="gate-desc"
                      placeholder="E.g., Deposit funds using local bank account details with instant settlement."
                      value={selectedGateway.description || ""}
                      onChange={(e) => setSelectedGateway(p => ({ ...p!, description: e.target.value }))}
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="gate-instruct">Payment Instructions (Markdown supported)</Label>
                    <Textarea
                      id="gate-instruct"
                      placeholder="Provide specific details (Bank account number, SWIFT code, routing codes, or crypto addresses)."
                      value={selectedGateway.instructions || ""}
                      onChange={(e) => setSelectedGateway(p => ({ ...p!, instructions: e.target.value }))}
                      className="mt-1 h-24"
                    />
                  </div>
                </div>

                {/* Crypto Specific fields */}
                {selectedGateway.type === "crypto" && (
                  <div className="grid gap-4 sm:grid-cols-2 p-4 border rounded-xl bg-secondary/10">
                    <div>
                      <Label htmlFor="gate-wallet">Receiving Wallet Address</Label>
                      <Input
                        id="gate-wallet"
                        placeholder="E.g., 0x9328... or T92881..."
                        value={selectedGateway.wallet_address || ""}
                        onChange={(e) => setSelectedGateway(p => ({ ...p!, wallet_address: e.target.value }))}
                        className="mt-1 font-mono text-xs"
                      />
                    </div>
                    <div>
                      <Label htmlFor="gate-qr">QR Image URL (Optional)</Label>
                      <Input
                        id="gate-qr"
                        placeholder="E.g., https://domain.com/qr.png"
                        value={selectedGateway.qr_image_url || ""}
                        onChange={(e) => setSelectedGateway(p => ({ ...p!, qr_image_url: e.target.value }))}
                        className="mt-1"
                      />
                    </div>
                  </div>
                )}

                {/* Limits & Fees */}
                <div className="grid gap-4 sm:grid-cols-2 p-4 border rounded-xl">
                  <div>
                    <Label htmlFor="gate-min">Min Transaction ($)</Label>
                    <Input
                      id="gate-min"
                      type="number"
                      value={selectedGateway.min_cents / 100}
                      onChange={(e) => setSelectedGateway(p => ({ ...p!, min_cents: Math.round(parseFloat(e.target.value) * 100) || 0 }))}
                      className="mt-1 font-mono"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="gate-max">Max Transaction ($)</Label>
                    <Input
                      id="gate-max"
                      type="number"
                      value={selectedGateway.max_cents / 100}
                      onChange={(e) => setSelectedGateway(p => ({ ...p!, max_cents: Math.round(parseFloat(e.target.value) * 100) || 0 }))}
                      className="mt-1 font-mono"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="gate-feepct">Percentage Fee (%)</Label>
                    <Input
                      id="gate-feepct"
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      value={selectedGateway.fee_percent}
                      onChange={(e) => setSelectedGateway(p => ({ ...p!, fee_percent: parseFloat(e.target.value) || 0 }))}
                      className="mt-1 font-mono"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="gate-flatfee">Flat Fee ($)</Label>
                    <Input
                      id="gate-flatfee"
                      type="number"
                      value={selectedGateway.fee_flat_cents / 100}
                      onChange={(e) => setSelectedGateway(p => ({ ...p!, fee_flat_cents: Math.round(parseFloat(e.target.value) * 100) || 0 }))}
                      className="mt-1 font-mono"
                      required
                    />
                  </div>
                </div>

                {/* Processing and ordering */}
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <Label htmlFor="gate-proctime">Processing Speed</Label>
                    <Input
                      id="gate-proctime"
                      placeholder="Instant, 1-3 business days"
                      value={selectedGateway.processing_time || ""}
                      onChange={(e) => setSelectedGateway(p => ({ ...p!, processing_time: e.target.value }))}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="gate-sort">Sort Order Index</Label>
                    <Input
                      id="gate-sort"
                      type="number"
                      value={selectedGateway.sort_order}
                      onChange={(e) => setSelectedGateway(p => ({ ...p!, sort_order: parseInt(e.target.value) || 0 }))}
                      className="mt-1 font-mono"
                      required
                    />
                  </div>
                  <div>
                    <Label>Active Status</Label>
                    <div className="mt-2.5 flex items-center">
                      <input
                        type="checkbox"
                        id="gate-active"
                        checked={selectedGateway.is_active}
                        onChange={(e) => setSelectedGateway(p => ({ ...p!, is_active: e.target.checked }))}
                        className="h-4 w-4 rounded border-gray-300 text-gold focus:ring-gold bg-black/20"
                      />
                      <label htmlFor="gate-active" className="ml-2 text-sm text-foreground">
                        Show to Clients
                      </label>
                    </div>
                  </div>
                </div>

                {/* Form Fields Builder */}
                <div className="border rounded-xl p-4 bg-secondary/5 space-y-4">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-gold">Custom Fields Schema</h3>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Define the input fields clients must supply (e.g. Account Number, Tx Hash, Upload Receipt).
                    </p>
                  </div>

                  {/* Existing Fields List */}
                  <div className="space-y-2">
                    {(selectedGateway.fields as CustomField[] ?? []).map((field, idx) => (
                      <div key={idx} className="flex items-center justify-between gap-3 text-xs p-2 bg-secondary/15 rounded-lg border">
                        <div className="min-w-0">
                          <p className="font-semibold text-foreground">{field.label}</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5 font-mono">
                            key: {field.key} · type: {field.type} {field.required ? "· Required" : ""}
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 text-destructive hover:bg-destructive/10"
                          onClick={() => removeField(idx)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ))}
                    {(selectedGateway.fields as CustomField[] ?? []).length === 0 && (
                      <p className="text-center py-4 text-xs text-muted-foreground border border-dashed rounded-lg bg-secondary/5">
                        No custom fields. Clients will only see standard amount input.
                      </p>
                    )}
                  </div>

                  {/* Add Field Form */}
                  <div className="border rounded-lg p-3 bg-card grid gap-3 sm:grid-cols-2">
                    <h4 className="col-span-full text-xs font-medium text-gold-soft flex items-center gap-1"><Settings2 className="h-3.5 w-3.5" /> Add Custom Input Field</h4>
                    <div>
                      <Label className="text-[10px]">Field Label</Label>
                      <Input
                        placeholder="E.g., Transaction Hash, Bank Routing"
                        value={newFieldLabel}
                        onChange={(e) => {
                          setNewFieldLabel(e.target.value);
                          if (!newFieldKey) {
                            setNewFieldKey(e.target.value.toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, ""));
                          }
                        }}
                        className="h-8 text-xs mt-1"
                      />
                    </div>
                    <div>
                      <Label className="text-[10px]">Database Key (Unique, lowercase)</Label>
                      <Input
                        placeholder="E.g., tx_hash, routing_no"
                        value={newFieldKey}
                        onChange={(e) => setNewFieldKey(e.target.value.toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, ""))}
                        className="h-8 text-xs mt-1 font-mono"
                      />
                    </div>
                    <div>
                      <Label className="text-[10px]">Input Element Type</Label>
                      <Select value={newFieldType} onValueChange={(val: any) => setNewFieldType(val)}>
                        <SelectTrigger className="h-8 text-xs mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="text">Text Box</SelectItem>
                          <SelectItem value="textarea">Multi-line Text</SelectItem>
                          <SelectItem value="number">Number Box</SelectItem>
                          <SelectItem value="date">Date picker</SelectItem>
                          <SelectItem value="select">Dropdown Menu</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-[10px]">Validation Requirement</Label>
                      <div className="mt-2.5 flex items-center">
                        <input
                          type="checkbox"
                          id="field-req"
                          checked={newFieldRequired}
                          onChange={(e) => setNewFieldRequired(e.target.checked)}
                          className="h-4 w-4 rounded border-gray-300 text-gold focus:ring-gold bg-black/20"
                        />
                        <label htmlFor="field-req" className="ml-2 text-xs text-foreground">
                          Required Input
                        </label>
                      </div>
                    </div>
                    {newFieldType === "select" && (
                      <div className="col-span-full">
                        <Label className="text-[10px]">Dropdown Options (Comma separated list)</Label>
                        <Input
                          placeholder="Option A, Option B, Option C"
                          value={newFieldOptions}
                          onChange={(e) => setNewFieldOptions(e.target.value)}
                          className="h-8 text-xs mt-1"
                        />
                      </div>
                    )}
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="sm" 
                      className="col-span-full text-xs hover:border-gold/40 mt-1"
                      onClick={addField}
                    >
                      Append Field to Schema
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full text-xs h-9"
                    onClick={() => setSelectedGateway(null)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="gilt"
                    className="w-full text-xs h-9"
                  >
                    Save Configuration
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
