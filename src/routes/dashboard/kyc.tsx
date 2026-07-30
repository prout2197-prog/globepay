import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { motion } from "motion/react";
import { BadgeCheck, FileUp, Loader2, ShieldCheck, UploadCloud } from "lucide-react";

import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { RequireAuth } from "@/components/dashboard/RequireAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useOperation } from "@/components/feedback/OperationFeedback";
import { supabase } from "@/integrations/supabase/client";
import { getMyProfile } from "@/lib/profile.functions";
import { getMyKyc, submitKyc } from "@/lib/kyc.functions";
import { ALL_COUNTRIES, getCountry } from "@/lib/countries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/dashboard/kyc")({
  head: () => ({
    meta: [
      { title: "Identity Verification — Global Next Pay" },
      {
        name: "description",
        content: "Country-aware identity verification with secure document upload and review.",
      },
      { property: "og:title", content: "Identity Verification — Global Next Pay" },
      {
        property: "og:description",
        content: "Country-aware identity verification with secure document upload and review.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <RequireAuth>
      <KycPage />
    </RequireAuth>
  ),
});

type Slot = "front" | "back" | "selfie" | "poa";

function KycPage() {
  const qc = useQueryClient();
  const op = useOperation();
  const fetchProfile = useServerFn(getMyProfile);
  const fetchKyc = useServerFn(getMyKyc);
  const submit = useServerFn(submitKyc);

  const profile = useQuery({ queryKey: ["my-profile"], queryFn: () => fetchProfile() });
  const kyc = useQuery({ queryKey: ["my-kyc"], queryFn: () => fetchKyc() });

  const [countryCode, setCountryCode] = useState<string>("");
  const [documentType, setDocumentType] = useState<string>("");
  const [documentNumber, setDocumentNumber] = useState("");
  const [taxId, setTaxId] = useState("");
  const [files, setFiles] = useState<Partial<Record<Slot, File>>>({});

  useEffect(() => {
    if (profile.data?.country_code && !countryCode) setCountryCode(profile.data.country_code);
  }, [profile.data?.country_code, countryCode]);

  const country = useMemo(() => getCountry(countryCode), [countryCode]);

  useEffect(() => {
    if (!country.documents.some((d) => d.value === documentType)) {
      setDocumentType(country.documents[0]?.value ?? "");
    }
  }, [country, documentType]);

  const status = kyc.data?.status ?? profile.data?.kyc_status ?? "pending";
  const locked = status === "approved" || (status === "pending" && Boolean(kyc.data));
  const selectedDoc = country.documents.find((d) => d.value === documentType);

  async function upload(slot: Slot, userId: string) {
    const file = files[slot];
    if (!file) return null;
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
    const path = `${userId}/${slot}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage
      .from("kyc-documents")
      .upload(path, file, { upsert: true, contentType: file.type || undefined });
    if (error) throw new Error(`Upload failed for ${slot}: ${error.message}`);
    return path;
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    await op.run({
      title: "Submit verification",
      success: "Documents received. Our compliance team will review within 24 hours.",
      action: async () => {
        const { data: auth } = await supabase.auth.getUser();
        const userId = auth.user?.id;
        if (!userId) throw new Error("Your session expired. Please sign in again.");
        if (!files.front) throw new Error("Upload the front of your identity document.");
        if (!files.selfie) throw new Error("Upload a selfie holding your document.");
        if (country.requiresProofOfAddress && !files.poa) {
          throw new Error(`Proof of address is required for ${country.name}.`);
        }

        const [front, back, selfie, poa] = await Promise.all([
          upload("front", userId),
          upload("back", userId),
          upload("selfie", userId),
          upload("poa", userId),
        ]);

        await submit({
          data: {
            country_code: country.code,
            document_type: documentType,
            document_number: documentNumber,
            tax_id: taxId || null,
            front_path: front!,
            back_path: back,
            selfie_path: selfie!,
            proof_of_address_path: poa,
          },
        });
      },
      onAcknowledge: () => {
        qc.invalidateQueries({ queryKey: ["my-kyc"] });
        qc.invalidateQueries({ queryKey: ["my-profile"] });
      },
    });
  }

  if (profile.isLoading || kyc.isLoading) {
    return (
      <DashboardShell title="Verification">
        <div className="grid h-64 place-items-center">
          <Loader2 className="h-6 w-6 animate-spin text-gold" />
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      title="Identity verification"
      subtitle="Requirements adapt to your country of residence."
    >
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-wrap items-center gap-4 rounded-3xl border bg-card p-6"
      >
        <ShieldCheck className="h-5 w-5 text-gold" />
        <div className="flex-1">
          <p className="text-sm">Current status</p>
          <p className="text-xs text-muted-foreground">
            {status === "approved"
              ? "Your identity is verified. All limits are unlocked."
              : status === "rejected"
                ? kyc.data?.review_notes ?? "Your last submission was rejected. Please resubmit."
                : kyc.data
                  ? "Under review by our compliance desk."
                  : "Not submitted yet."}
          </p>
        </div>
        <Badge
          variant="outline"
          className={cn("uppercase tracking-[0.18em]", status === "approved" && "border-gold/40 text-gold")}
        >
          {status}
        </Badge>
      </motion.div>

      {status === "approved" ? (
        <div className="mt-6 grid place-items-center rounded-3xl border bg-card p-12 text-center">
          <BadgeCheck className="h-10 w-10 text-gold" />
          <h2 className="mt-4 text-xl tracking-tight">Verification complete</h2>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            Your {getCountry(kyc.data?.country_code).name} documents were accepted. Withdrawal and
            deposit limits are fully unlocked.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 grid gap-6 lg:grid-cols-3">
          <section className="rounded-3xl border bg-card p-7 lg:col-span-2">
            <h2 className="text-sm font-semibold tracking-tight">Identity details</h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <Label>Country of residence</Label>
                <Select value={countryCode} onValueChange={setCountryCode} disabled={locked}>
                  <SelectTrigger className="mt-2">
                    <SelectValue placeholder="Select country" />
                  </SelectTrigger>
                  <SelectContent>
                    {ALL_COUNTRIES.map((c) => (
                      <SelectItem key={c.code} value={c.code}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Document type</Label>
                <Select value={documentType} onValueChange={setDocumentType} disabled={locked}>
                  <SelectTrigger className="mt-2">
                    <SelectValue placeholder="Select document" />
                  </SelectTrigger>
                  <SelectContent>
                    {country.documents.map((d) => (
                      <SelectItem key={d.value} value={d.value}>
                        {d.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="docno">Document number</Label>
                <Input
                  id="docno"
                  value={documentNumber}
                  onChange={(e) => setDocumentNumber(e.target.value.toUpperCase())}
                  className="mt-2 font-mono tracking-[0.1em]"
                  placeholder={selectedDoc?.hint ?? "As printed on the document"}
                  disabled={locked}
                  required
                />
                {selectedDoc?.hint ? (
                  <p className="mt-2 text-xs text-muted-foreground">{selectedDoc.hint}</p>
                ) : null}
              </div>

              <div>
                <Label htmlFor="taxid">
                  {country.taxLabel}
                  {country.taxRequired ? "" : " (optional)"}
                </Label>
                <Input
                  id="taxid"
                  value={taxId}
                  onChange={(e) => setTaxId(e.target.value)}
                  className="mt-2"
                  disabled={locked}
                  required={country.taxRequired}
                />
              </div>
            </div>

            <h2 className="mt-8 text-sm font-semibold tracking-tight">Documents</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <FileSlot
                slot="front"
                label="Document — front"
                required
                file={files.front}
                disabled={locked}
                onPick={(f) => setFiles((p) => ({ ...p, front: f }))}
              />
              <FileSlot
                slot="back"
                label="Document — back"
                file={files.back}
                disabled={locked}
                onPick={(f) => setFiles((p) => ({ ...p, back: f }))}
              />
              <FileSlot
                slot="selfie"
                label="Selfie holding document"
                required
                file={files.selfie}
                disabled={locked}
                onPick={(f) => setFiles((p) => ({ ...p, selfie: f }))}
              />
              <FileSlot
                slot="poa"
                label="Proof of address"
                required={country.requiresProofOfAddress}
                file={files.poa}
                disabled={locked}
                onPick={(f) => setFiles((p) => ({ ...p, poa: f }))}
              />
            </div>

            <Button type="submit" variant="gilt" size="lg" className="mt-8 w-full" disabled={locked}>
              {locked ? "Submission under review" : "Submit for verification"}
            </Button>
          </section>

          <aside className="rounded-3xl border bg-card p-7">
            <h2 className="text-sm font-semibold tracking-tight">
              Requirements for {country.name}
            </h2>
            <ul className="mt-5 space-y-3 text-sm text-muted-foreground">
              <li>Accepted documents: {country.documents.map((d) => d.label).join(", ")}.</li>
              <li>
                {country.taxLabel} is {country.taxRequired ? "mandatory" : "optional"}.
              </li>
              <li>
                Proof of address {country.requiresProofOfAddress ? "is required" : "is not required"}{" "}
                (utility bill or bank statement, under 3 months old).
              </li>
              <li>Files must be JPG, PNG or PDF and under 10 MB.</li>
              <li>Documents are encrypted and stored in a private vault.</li>
            </ul>
          </aside>
        </form>
      )}
    </DashboardShell>
  );
}

function FileSlot({
  slot,
  label,
  required,
  file,
  disabled,
  onPick,
}: {
  slot: Slot;
  label: string;
  required?: boolean;
  file?: File;
  disabled?: boolean;
  onPick: (file: File | undefined) => void;
}) {
  return (
    <label
      htmlFor={`file-${slot}`}
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed p-6 text-center transition-colors",
        file ? "border-gold/45 bg-gold/6" : "hover:border-gold/35",
        disabled && "pointer-events-none opacity-60",
      )}
    >
      {file ? (
        <FileUp className="h-5 w-5 text-gold" />
      ) : (
        <UploadCloud className="h-5 w-5 text-muted-foreground" />
      )}
      <span className="mt-3 text-xs uppercase tracking-[0.2em]">
        {label}
        {required ? " *" : ""}
      </span>
      <span className="mt-1 max-w-full truncate text-xs text-muted-foreground">
        {file ? file.name : "Click to upload"}
      </span>
      <input
        id={`file-${slot}`}
        type="file"
        accept="image/png,image/jpeg,application/pdf"
        className="hidden"
        disabled={disabled}
        onChange={(e) => {
          const picked = e.target.files?.[0];
          if (picked && picked.size > 10 * 1024 * 1024) return;
          onPick(picked);
        }}
      />
    </label>
  );
}
