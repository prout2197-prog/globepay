import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { motion } from "motion/react";
import { Check, Copy, Eye, EyeOff, Loader2, Lock, Snowflake, Star } from "lucide-react";

import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { RequireAuth } from "@/components/dashboard/RequireAuth";
import { VirtualCard, type CardTier } from "@/components/cards/VirtualCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useOperation } from "@/components/feedback/OperationFeedback";
import { getMyProfile } from "@/lib/profile.functions";
import {
  activateCard,
  issueCard,
  listCardProducts,
  listMyCards,
  revealCardSecrets,
  setCardFreeze,
  setPrimaryCard,
} from "@/lib/cards.functions";
import { formatCardNumber } from "@/lib/card-generator";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/dashboard/cards")({
  head: () => ({
    meta: [
      { title: "Virtual Cards — Global Next Pay" },
      { name: "description", content: "Issue, activate and manage your premium virtual cards." },
      { property: "og:title", content: "Virtual Cards — Global Next Pay" },
      {
        property: "og:description",
        content: "Issue, activate and manage your premium virtual cards.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <RequireAuth>
      <CardsPage />
    </RequireAuth>
  ),
});

const money = (cents: number, currency = "USD") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(
    cents / 100,
  );

function CardsPage() {
  const qc = useQueryClient();
  const op = useOperation();
  const fetchProducts = useServerFn(listCardProducts);
  const fetchCards = useServerFn(listMyCards);
  const fetchProfile = useServerFn(getMyProfile);
  const issue = useServerFn(issueCard);
  const activate = useServerFn(activateCard);
  const makePrimary = useServerFn(setPrimaryCard);
  const freeze = useServerFn(setCardFreeze);
  const reveal = useServerFn(revealCardSecrets);

  const products = useQuery({ queryKey: ["card-products"], queryFn: () => fetchProducts() });
  const cards = useQuery({ queryKey: ["my-cards"], queryFn: () => fetchCards() });
  const profile = useQuery({ queryKey: ["my-profile"], queryFn: () => fetchProfile() });

  const [picker, setPicker] = useState(false);
  const [selected, setSelected] = useState<string>("elite");
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [secrets, setSecrets] = useState<Record<string, { card_number: string; cvv: string }>>({});

  async function loadSecrets(cardId: string) {
    const cached = secrets[cardId];
    if (cached) return cached;
    const fetched = await reveal({ data: { card_id: cardId } });
    setSecrets((p) => ({ ...p, [cardId]: fetched }));
    return fetched;
  }
  const [codes, setCodes] = useState<Record<string, string>>({});
  const [issuedCode, setIssuedCode] = useState<{ code: string; last4: string } | null>(null);

  const holder = profile.data?.full_name ?? "Card holder";
  const catalogue = products.data ?? [];
  const preview = useMemo(
    () => catalogue.find((p) => p.code === selected) ?? catalogue[0],
    [catalogue, selected],
  );

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["my-cards"] });
    qc.invalidateQueries({ queryKey: ["my-profile"] });
  };

  const issueMutation = useMutation({ mutationFn: issue });

  async function handleIssue() {
    const product = preview;
    if (!product) return;
    await op.run({
      title: `Issue ${product.name}`,
      success: `Your ${product.name} has been issued. Use the activation code to switch it on.`,
      okLabel: "Show activation code",
      action: async () => {
        const created = await issueMutation.mutateAsync({ data: { product_code: product.code } });
        return created;
      },
      onAcknowledge: (created) => {
        setPicker(false);
        refresh();
        if (created?.activation_code) {
          setIssuedCode({ code: created.activation_code, last4: created.last4 });
        }
      },
    });
  }

  if (products.isLoading || cards.isLoading || profile.isLoading) {
    return (
      <DashboardShell title="Virtual cards">
        <div className="grid h-64 place-items-center">
          <Loader2 className="h-6 w-6 animate-spin text-gold" />
        </div>
      </DashboardShell>
    );
  }

  const myCards = cards.data ?? [];

  return (
    <DashboardShell
      title="Virtual cards"
      subtitle="Issue a card, activate it, then unlock deposits and withdrawals."
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[0.68rem] uppercase tracking-[0.28em] text-muted-foreground">
            {myCards.length} card{myCards.length === 1 ? "" : "s"} in your wallet
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {profile.data?.card_activated
              ? "An active card is on file — payments are enabled."
              : "No active card yet. Activation is required before any money movement."}
          </p>
        </div>
        <Button variant="gilt" size="lg" onClick={() => setPicker(true)}>
          Select your card
        </Button>
      </div>

      {myCards.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-6 grid items-center gap-8 rounded-3xl border bg-card p-8 lg:grid-cols-2"
        >
          <VirtualCard holder={holder} tier="elite" />
          <div>
            <h2 className="text-lg tracking-tight">Your wallet is empty</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Choose a tier to instantly issue a virtual card in your name. Cards arrive in a
              pending state with a one-time activation code.
            </p>
            <Button variant="emerald" size="lg" className="mt-6" onClick={() => setPicker(true)}>
              Issue my first card
            </Button>
          </div>
        </motion.div>
      ) : (
        <div className="mt-6 grid gap-6 xl:grid-cols-2">
          {myCards.map((card, index) => {
            const product = (card as unknown as { product: { name: string; tier: string } }).product;
            const tier = (product?.tier ?? "elite") as CardTier;
            const show = Boolean(revealed[card.id]);
            const expiry = `${String(card.expiry_month).padStart(2, "0")}/${String(card.expiry_year).padStart(2, "0")}`;
            return (
              <motion.article
                key={card.id}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.06 }}
                className="rounded-3xl border bg-card p-6"
              >
                <VirtualCard
                  tier={tier}
                  reveal={show}
                  className="mx-auto"
                  face={{
                    number: secrets[card.id]
                      ? formatCardNumber(secrets[card.id]!.card_number)
                      : `•••• •••• •••• ${card.last4}`,
                    masked: `•••• •••• •••• ${card.last4}`,
                    expiry,
                    cvv: secrets[card.id]?.cvv ?? "•••",
                    holder: card.holder_name,
                    scheme: card.scheme,
                  }}
                />

                <div className="mt-6 flex flex-wrap items-center gap-2">
                  <span className="text-sm">{product?.name ?? "Virtual card"}</span>
                  <Badge
                    variant="outline"
                    className={cn(
                      "uppercase tracking-[0.16em]",
                      card.status === "active" && "border-gold/40 text-gold",
                    )}
                  >
                    {card.status}
                  </Badge>
                  {card.is_primary ? (
                    <Badge variant="secondary" className="uppercase tracking-[0.16em]">
                      Primary
                    </Badge>
                  ) : null}
                </div>

                {card.status === "pending" ? (
                  <form
                    className="mt-5 flex flex-wrap items-end gap-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      op.run({
                        title: "Activate card",
                        success: "Card activated. Deposits and withdrawals are now unlocked.",
                        action: async () => {
                          await activate({
                            data: { card_id: card.id, code: codes[card.id] ?? "" },
                          });
                        },
                        onAcknowledge: refresh,
                      });
                    }}
                  >
                    <div className="min-w-[12rem] flex-1">
                      <Label htmlFor={`code-${card.id}`}>Activation code</Label>
                      <Input
                        id={`code-${card.id}`}
                        value={codes[card.id] ?? ""}
                        onChange={(e) =>
                          setCodes((prev) => ({ ...prev, [card.id]: e.target.value.toUpperCase() }))
                        }
                        placeholder="XXXXXXXX"
                        className="mt-2 font-mono tracking-[0.24em]"
                        maxLength={8}
                      />
                    </div>
                    <Button type="submit" variant="gilt" size="lg">
                      <Lock className="mr-2 h-4 w-4" /> Activate
                    </Button>
                    {card.activation_code ? (
                      <button
                        type="button"
                        className="text-xs text-muted-foreground underline-offset-4 hover:text-gold hover:underline"
                        onClick={() =>
                          setCodes((prev) => ({ ...prev, [card.id]: card.activation_code! }))
                        }
                      >
                        Fill issued code
                      </button>
                    ) : null}
                  </form>
                ) : (
                  <div className="mt-5 flex flex-wrap gap-2">
                    <Button
                      variant="glass"
                      onClick={async () => {
                        if (show) {
                          setRevealed((p) => ({ ...p, [card.id]: false }));
                          return;
                        }
                        await loadSecrets(card.id);
                        setRevealed((p) => ({ ...p, [card.id]: true }));
                      }}
                    >
                      {show ? <EyeOff className="mr-2 h-4 w-4" /> : <Eye className="mr-2 h-4 w-4" />}
                      {show ? "Hide details" : "Reveal details"}
                    </Button>
                    <Button
                      variant="glass"
                      onClick={() =>
                        op.run({
                          title: "Copy card number",
                          success: "Card number copied to your clipboard.",
                          action: async () => {
                            const secret = await loadSecrets(card.id);
                            await navigator.clipboard.writeText(secret.card_number);
                          },
                        })
                      }
                    >
                      <Copy className="mr-2 h-4 w-4" /> Copy number
                    </Button>
                    <Button
                      variant="glass"
                      onClick={() =>
                        op.run({
                          title: card.status === "frozen" ? "Unfreeze card" : "Freeze card",
                          success:
                            card.status === "frozen"
                              ? "Card unfrozen — spending is enabled again."
                              : "Card frozen. No transactions will be authorised.",
                          action: async () => {
                            await freeze({
                              data: { card_id: card.id, frozen: card.status !== "frozen" },
                            });
                          },
                          onAcknowledge: refresh,
                        })
                      }
                    >
                      <Snowflake className="mr-2 h-4 w-4" />
                      {card.status === "frozen" ? "Unfreeze" : "Freeze"}
                    </Button>
                    {!card.is_primary ? (
                      <Button
                        variant="glass"
                        onClick={() =>
                          op.run({
                            title: "Set primary card",
                            success: "This card is now your primary payment card.",
                            action: async () => {
                              await makePrimary({ data: { card_id: card.id } });
                            },
                            onAcknowledge: refresh,
                          })
                        }
                      >
                        <Star className="mr-2 h-4 w-4" /> Make primary
                      </Button>
                    ) : null}
                  </div>
                )}
              </motion.article>
            );
          })}
        </div>
      )}

      {/* Tier picker */}
      <Dialog open={picker} onOpenChange={setPicker}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Select your card</DialogTitle>
            <DialogDescription>
              Every tier is issued instantly in your legal name and activated with a one-time code.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <VirtualCard holder={holder} tier={(preview?.tier ?? "elite") as CardTier} />
              {preview ? (
                <ul className="mt-5 space-y-2 text-sm text-muted-foreground">
                  {(preview.features as string[]).map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                      <span>{f}</span>
                    </li>
                  ))}
                  <li className="pt-2 text-xs uppercase tracking-[0.2em]">
                    Daily limit {money(Number(preview.daily_limit_cents), preview.currency)}
                  </li>
                </ul>
              ) : null}
            </div>

            <div className="max-h-[22rem] space-y-2 overflow-y-auto pr-1">
              {catalogue.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => setSelected(product.code)}
                  className={cn(
                    "w-full rounded-2xl border p-4 text-left transition-colors",
                    selected === product.code
                      ? "border-gold/50 bg-gold/8"
                      : "hover:border-gold/30 bg-card/60",
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm uppercase tracking-[0.14em]">{product.name}</span>
                    <span className="font-mono text-sm text-gold">
                      {money(product.price_cents, product.currency)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {product.scheme} · {money(product.monthly_fee_cents, product.currency)}/mo ·
                    limit {money(Number(product.monthly_limit_cents), product.currency)}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <Button
            variant="gilt"
            size="lg"
            className="mt-2 w-full"
            disabled={!preview}
            onClick={handleIssue}
          >
            Issue {preview?.name ?? "card"}
          </Button>
        </DialogContent>
      </Dialog>

      {/* Activation code reveal */}
      <Dialog open={Boolean(issuedCode)} onOpenChange={(o) => !o && setIssuedCode(null)}>
        <DialogContent className="max-w-md text-center">
          <DialogHeader>
            <DialogTitle>Your activation code</DialogTitle>
            <DialogDescription>
              Enter this code on the card ending {issuedCode?.last4} to activate it.
            </DialogDescription>
          </DialogHeader>
          <p className="my-4 font-mono text-3xl tracking-[0.36em] text-gilt">{issuedCode?.code}</p>
          <Button variant="gilt" size="lg" onClick={() => setIssuedCode(null)}>
            Got it
          </Button>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}
