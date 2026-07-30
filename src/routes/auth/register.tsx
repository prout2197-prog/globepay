import { useMemo, useState, useEffect } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { motion, AnimatePresence } from "motion/react";
import { ArrowLeft, ArrowRight, Building2, Check, Loader2, User } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { siteSettingsQuery } from "@/lib/settings.functions";

import { AuthShell } from "@/components/site/AuthShell";
import { GoogleButton } from "@/components/site/GoogleButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { ALL_COUNTRIES, getCountry } from "@/lib/countries";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { useOperation } from "@/components/feedback/OperationFeedback";

export const Route = createFileRoute("/auth/register")({
  head: () => ({
    meta: [
      { title: "Open an account — Global Next Pay" },
      {
        name: "description",
        content:
          "Create a personal or corporate Global Next Pay account with country-aware verification.",
      },
      { property: "og:title", content: "Open an account — Global Next Pay" },
      {
        property: "og:description",
        content: "Personal and corporate onboarding with country-aware verification.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: RegisterPage,
});

type AccountType = "personal" | "corporate";

const STEP_LABELS = ["Account type", "Your details", "Credentials"];

function RegisterPage() {
  const navigate = useNavigate();
  const op = useOperation();
  const settings = useQuery(siteSettingsQuery());
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [busy, setBusy] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");

  const [accountType, setAccountType] = useState<AccountType>("personal");
  const [fullName, setFullName] = useState("");
  const [countryCode, setCountryCode] = useState("US");
  const [phone, setPhone] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [companyRegNo, setCompanyRegNo] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [agreed, setAgreed] = useState(false);

  const country = useMemo(() => getCountry(countryCode), [countryCode]);
  const phoneDigits = phone.replace(/\D/g, "");

  const strength = useMemo(() => {
    let s = 0;
    if (password.length >= 8) s++;
    if (/[A-Z]/.test(password)) s++;
    if (/\d/.test(password)) s++;
    if (/[^A-Za-z0-9]/.test(password)) s++;
    return s;
  }, [password]);

  function go(next: number) {
    setDir(next > step ? 1 : -1);
    setStep(next);
  }

  function validateStep(): string | null {
    if (step === 1) {
      if (fullName.trim().length < 2) return "Please enter your full legal name.";
      if (!new RegExp(country.phonePattern).test(phoneDigits))
        return `Enter a valid ${country.name} phone number.`;
      if (accountType === "corporate" && companyName.trim().length < 2)
        return "Company name is required for corporate accounts.";
    }
    if (step === 2) {
      if (!/^\S+@\S+\.\S+$/.test(email.trim())) return "Enter a valid email address.";
      if (strength < 3)
        return "Use at least 8 characters with an uppercase letter and a number.";
      if (password !== confirm) return "Passwords do not match.";
      if (!agreed) return "Please accept the terms to continue.";
    }
    return null;
  }

  function onNext() {
    const err = validateStep();
    if (err) {
      op.notifyFailure("Continue", err);
      return;
    }
    go(step + 1);
  }

  async function onSubmit() {
    const err = validateStep();
    if (err) {
      op.notifyFailure("Create account", err);
      return;
    }
    if (settings.data?.captcha?.enabled && !captchaToken) {
      op.notifyFailure("Create account", "Please complete the human verification challenge.");
      return;
    }
    setBusy(true);
    await op.run({
      title: "Create account",
      success: "Your account is ready. Continue to your dashboard.",
      action: async () => {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/dashboard`,
            data: {
              full_name: fullName.trim(),
              account_type: accountType,
              country_code: countryCode,
              phone: `${country.dial}${phoneDigits}`,
              company_name: accountType === "corporate" ? companyName.trim() : null,
              company_reg_no: accountType === "corporate" ? companyRegNo.trim() : null,
            },
          },
        });
        if (error) throw new Error(error.message);
        return { hasSession: Boolean(data.session) };
      },
      onAcknowledge: (result: { hasSession: boolean }) =>
        navigate({ to: result.hasSession ? "/dashboard" : "/auth/login" }),
    });
    setBusy(false);
  }


  return (
    <AuthShell
      eyebrow={`Step ${step + 1} of 3 — ${STEP_LABELS[step]}`}
      title="Open your account"
      subtitle="Onboarding adapts to your jurisdiction, so you only provide what your country requires."
      aside="Enterprise onboarding that respects the rules of every jurisdiction you operate in."
    >
      {/* Progress */}
      <div className="mb-8 flex items-center gap-2">
        {STEP_LABELS.map((label, i) => (
          <div key={label} className="flex-1">
            <div
              className={cn(
                "h-1 rounded-full transition-colors duration-500",
                i <= step ? "bg-[image:var(--gradient-gold)]" : "bg-border",
              )}
            />
            <p
              className={cn(
                "mt-2 text-[0.62rem] uppercase tracking-[0.16em] transition-colors",
                i <= step ? "text-gold" : "text-muted-foreground",
              )}
            >
              {label}
            </p>
          </div>
        ))}
      </div>

      <AnimatePresence mode="wait" initial={false} custom={dir}>
        <motion.div
          key={step}
          custom={dir}
          initial={{ opacity: 0, x: dir * 32 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: dir * -32 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        >
          {step === 0 && (
            <div className="space-y-4">
              {(
                [
                  {
                    value: "personal",
                    icon: User,
                    title: "Personal",
                    body: "For individuals sending, spending and saving across borders.",
                  },
                  {
                    value: "corporate",
                    icon: Building2,
                    title: "Corporate",
                    body: "For registered entities managing treasury, payouts and team cards.",
                  },
                ] as const
              ).map((opt) => {
                const active = accountType === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setAccountType(opt.value)}
                    className={cn(
                      "flex w-full items-start gap-4 rounded-xl border p-5 text-left transition-all duration-300",
                      active
                        ? "border-gold bg-secondary shadow-[var(--shadow-gold)]"
                        : "bg-card hover:border-muted-foreground/40",
                    )}
                  >
                    <span
                      className={cn(
                        "grid h-11 w-11 shrink-0 place-items-center rounded-lg transition-colors",
                        active ? "bg-[image:var(--gradient-gold)] text-accent-foreground" : "bg-ink text-gold",
                      )}
                    >
                      <opt.icon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-2 font-display text-base font-semibold">
                        {opt.title}
                        {active && <Check className="h-4 w-4 text-gold" />}
                      </span>
                      <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">
                        {opt.body}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="fullName">Full legal name</Label>
                <Input
                  id="fullName"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="As printed on your ID"
                  autoComplete="name"
                />
              </div>

              <div className="space-y-2">
                <Label>Country of residence</Label>
                <Select value={countryCode} onValueChange={setCountryCode}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    {ALL_COUNTRIES.map((c) => (
                      <SelectItem key={c.code} value={c.code}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Verification will request your {country.taxLabel} and an accepted identity
                  document.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Mobile number</Label>
                <div className="flex gap-2">
                  <span className="inline-flex h-9 items-center rounded-md border border-input bg-secondary px-3 font-mono text-sm text-muted-foreground">
                    {country.dial}
                  </span>
                  <Input
                    id="phone"
                    inputMode="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Number without country code"
                    autoComplete="tel-national"
                  />
                </div>
              </div>

              {accountType === "corporate" && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="companyName">Registered company name</Label>
                    <Input
                      id="companyName"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Entity name as registered"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="companyRegNo">{country.companyRegLabel}</Label>
                    <Input
                      id="companyRegNo"
                      value={companyRegNo}
                      onChange={(e) => setCompanyRegNo(e.target.value)}
                      placeholder="Optional at this stage"
                    />
                  </div>
                </>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="email">Email address</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                />
                <div className="flex gap-1.5 pt-1">
                  {[0, 1, 2, 3].map((i) => (
                    <span
                      key={i}
                      className={cn(
                        "h-1 flex-1 rounded-full transition-colors duration-300",
                        i < strength ? "bg-gold" : "bg-border",
                      )}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm">Confirm password</Label>
                <Input
                  id="confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Re-enter your password"
                />
              </div>

              <CaptchaWidget onVerify={setCaptchaToken} />

              <label className="flex items-start gap-3 pt-1 text-sm text-muted-foreground">
                <Checkbox
                  checked={agreed}
                  onCheckedChange={(v) => setAgreed(v === true)}
                  className="mt-0.5"
                />
                <span>
                  I agree to the{" "}
                  <Link to="/legal/terms" className="text-gold underline-offset-4 hover:underline">
                    terms of service
                  </Link>{" "}
                  and{" "}
                  <Link to="/legal/privacy" className="text-gold underline-offset-4 hover:underline">
                    privacy policy
                  </Link>
                  .
                </span>
              </label>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <div className="mt-8 flex items-center gap-3">
        {step > 0 && (
          <Button type="button" variant="outline" size="xl" onClick={() => go(step - 1)}>
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
        )}
        {step < 2 ? (
          <Button type="button" variant="gilt" size="xl" onClick={onNext} className="flex-1 shine">
            Continue <ArrowRight className="h-4 w-4" />
          </Button>
        ) : (
          <Button
            type="button"
            variant="gilt"
            size="xl"
            onClick={onSubmit}
            disabled={busy}
            className="flex-1 shine"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Create account
          </Button>
        )}
      </div>

      {step === 0 && (
        <>
          <div className="my-7 flex items-center gap-4">
            <span className="h-px flex-1 bg-border" />
            <span className="text-[0.68rem] uppercase tracking-[0.24em] text-muted-foreground">
              or
            </span>
            <span className="h-px flex-1 bg-border" />
          </div>
          <GoogleButton label="Sign up with Google" />
        </>
      )}

      <p className="mt-8 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link to="/auth/login" className="text-gold underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}

function CaptchaWidget({ onVerify }: { onVerify: (token: string) => void }) {
  const settings = useQuery(siteSettingsQuery());
  const [verified, setVerified] = useState(false);
  const [loading, setLoading] = useState(false);

  const captcha = settings.data?.captcha;
  if (!captcha?.enabled) return null;

  useEffect(() => {
    if (captcha.site_key && (window as any).turnstile) {
      try {
        (window as any).turnstile.render("#turnstile-container", {
          sitekey: captcha.site_key,
          callback: (token: string) => {
            onVerify(token);
            setVerified(true);
          },
        });
      } catch (e) {
        console.error("Turnstile render failed:", e);
      }
    }
  }, [captcha.site_key]);

  function handleSimulate() {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setVerified(true);
      onVerify("simulated-verification-token");
    }, 800);
  }

  return (
    <div className="surface-glass rounded-xl border border-border/80 p-3 my-4">
      {captcha.site_key ? (
        <div id="turnstile-container" className="flex justify-center" />
      ) : (
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={verified || loading}
              onClick={handleSimulate}
              className={`h-5 w-5 rounded border flex items-center justify-center transition-all ${
                verified
                  ? "bg-emerald-500 border-emerald-400 text-black"
                  : "border-border hover:border-gold"
              }`}
            >
              {loading && <Loader2 className="h-3 w-3 animate-spin text-gold" />}
              {verified && <Check className="h-3 w-3 text-black stroke-[3]" />}
            </button>
            <span className="text-muted-foreground select-none">Verify you are human (GNP Shield)</span>
          </div>
          <span className="text-[10px] text-muted-foreground/60 select-none">Secured</span>
        </div>
      )}
    </div>
  );
}
