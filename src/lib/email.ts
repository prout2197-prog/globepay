/** Utility to send transactional emails via the Resend API.
 * This runs strictly on the server (inside server functions or middleware)
 * so it will not leak the API key to client bundles.
 */
export async function sendTransactionEmail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn(
      `[Email Simulation] No RESEND_API_KEY set. Email would be sent to: ${to}. Subject: "${subject}"`
    );
    return { success: false, reason: "RESEND_API_KEY missing" };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from: "Global Next Pay <onboarding@resend.dev>",
        to: [to],
        subject,
        html,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("[Resend Email Error] API responded with:", errorText);
      return { success: false, reason: errorText };
    }

    const data = await response.json();
    console.log("[Resend Email Success] Message ID:", (data as any)?.id);
    return { success: true, messageId: (data as any)?.id };
  } catch (error: any) {
    console.error("[Resend Email Exception] Failed to execute fetch:", error);
    return { success: false, reason: error.message };
  }
}
