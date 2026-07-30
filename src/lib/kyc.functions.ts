import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { getCountry } from "@/lib/countries";

const submissionSchema = z.object({
  country_code: z.string().min(2).max(2),
  document_type: z.string().trim().min(2).max(40),
  document_number: z.string().trim().min(3).max(40),
  tax_id: z.string().trim().max(40).optional().nullable(),
  front_path: z.string().trim().min(3).max(300),
  back_path: z.string().trim().max(300).optional().nullable(),
  selfie_path: z.string().trim().min(3).max(300),
  proof_of_address_path: z.string().trim().max(300).optional().nullable(),
});

export const getMyKyc = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("kyc_submissions")
      .select("*")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  });

export const submitKyc = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => submissionSchema.parse(raw))
  .handler(async ({ data, context }) => {
    const country = getCountry(data.country_code);

    const doc = country.documents.find((d) => d.value === data.document_type);
    if (!doc) throw new Error(`That document type is not accepted for ${country.name}.`);
    if (doc.pattern && !new RegExp(doc.pattern, "i").test(data.document_number.replace(/\s/g, ""))) {
      throw new Error(`The ${doc.label} number format is not valid for ${country.name}.`);
    }
    if (country.taxRequired && !data.tax_id?.trim()) {
      throw new Error(`${country.taxLabel} is required for ${country.name}.`);
    }
    if (data.tax_id?.trim() && country.taxPattern) {
      if (!new RegExp(country.taxPattern, "i").test(data.tax_id.trim())) {
        throw new Error(`${country.taxLabel} is not valid for ${country.name}.`);
      }
    }
    if (country.requiresProofOfAddress && !data.proof_of_address_path) {
      throw new Error(`Proof of address is required for ${country.name}.`);
    }

    const { data: existing } = await context.supabase
      .from("kyc_submissions")
      .select("id, status")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existing?.status === "approved") {
      throw new Error("Your identity is already verified.");
    }
    if (existing?.status === "pending") {
      throw new Error("A submission is already under review. Please wait for the outcome.");
    }

    const payload = {
      user_id: context.userId,
      country_code: data.country_code,
      document_type: data.document_type,
      document_number: data.document_number.trim(),
      tax_id: data.tax_id?.trim() || null,
      front_path: data.front_path,
      back_path: data.back_path || null,
      selfie_path: data.selfie_path,
      proof_of_address_path: data.proof_of_address_path || null,
      status: "pending" as const,
      review_notes: null,
      reviewed_at: null,
      reviewed_by: null,
    };

    const { error } = existing
      ? await context.supabase.from("kyc_submissions").update(payload).eq("id", existing.id)
      : await context.supabase.from("kyc_submissions").insert(payload);
    if (error) throw new Error(error.message);

    const { error: profileError } = await context.supabase
      .from("profiles")
      .update({ kyc_status: "pending" })
      .eq("id", context.userId);
    if (profileError) throw new Error(profileError.message);

    return { ok: true };
  });
