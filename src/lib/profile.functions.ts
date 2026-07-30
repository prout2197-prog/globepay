import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { ALL_COUNTRIES, getCountry } from "@/lib/countries";

const profileSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  account_type: z.enum(["personal", "corporate"]),
  country_code: z.string().refine((c) => ALL_COUNTRIES.some((x) => x.code === c), "Unsupported country"),
  phone: z.string().trim().min(5).max(20),
  date_of_birth: z.string().trim().optional().nullable(),
  address_line: z.string().trim().max(200).optional().nullable(),
  city: z.string().trim().max(120).optional().nullable(),
  postal_code: z.string().trim().max(24).optional().nullable(),
  company_name: z.string().trim().max(160).optional().nullable(),
  company_reg_no: z.string().trim().max(80).optional().nullable(),
  company_incorporated_on: z.string().trim().optional().nullable(),
});

export const getMyProfile = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("profiles")
      .select("*")
      .eq("id", context.userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  });

export const upsertMyProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => profileSchema.parse(raw))
  .handler(async ({ data, context }) => {
    const country = getCountry(data.country_code);

    // Server-side country rules — never trust the client's validation.
    const digits = data.phone.replace(/\D/g, "");
    if (!new RegExp(country.phonePattern).test(digits)) {
      throw new Error(`Phone number is not valid for ${country.name}.`);
    }
    if (data.postal_code && country.postalPattern) {
      if (!new RegExp(country.postalPattern, "i").test(data.postal_code.trim())) {
        throw new Error(`${country.postalLabel} is not valid for ${country.name}.`);
      }
    }
    if (data.account_type === "corporate" && !data.company_name?.trim()) {
      throw new Error("Company name is required for corporate accounts.");
    }

    const { error } = await context.supabase
      .from("profiles")
      .update({
        full_name: data.full_name,
        account_type: data.account_type,
        country_code: data.country_code,
        phone: `${country.dial}${digits}`,
        date_of_birth: data.date_of_birth || null,
        address_line: data.address_line || null,
        city: data.city || null,
        postal_code: data.postal_code || null,
        company_name: data.company_name || null,
        company_reg_no: data.company_reg_no || null,
        company_incorporated_on: data.company_incorporated_on || null,
        onboarding_completed: true,
      })
      .eq("id", context.userId);

    if (error) throw new Error(error.message);
    return { ok: true };
  });
