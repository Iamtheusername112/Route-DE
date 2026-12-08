export type ResetMailResult = "sent" | "unconfigured" | "failed";

export async function sendPasswordResetEmail(to: string, link: string): Promise<ResetMailResult> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) return "unconfigured";

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: "Reset your RouteDE password",
        text: [
          "Use this link to choose a new RouteDE password. It expires in one hour.",
          "",
          link,
          "",
          "If you did not ask for this, you can ignore this email. Your password stays the same.",
        ].join("\n"),
      }),
    });
    return response.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}
