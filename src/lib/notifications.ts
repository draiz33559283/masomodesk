export async function sendOtpNotification(params: {
  channel: "EMAIL" | "SMS";
  destination: string;
  code: string;
  fullName: string;
}) {
  const message = `MasomoDesk Security: Hi ${params.fullName}, your password reset code is ${params.code}. It expires in 10 minutes.`;

  if (params.channel === "SMS") {
    const apiKey = process.env.AT_API_KEY;
    const username = process.env.AT_USERNAME;
    if (apiKey && username) {
      const form = new URLSearchParams({
        username,
        to: params.destination.startsWith("+") ? params.destination : `+${params.destination}`,
        message,
      });
      await fetch("https://africastalking.com", {
        method: "POST",
        headers: {
          apiKey,
          Accept: "application/json",
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: form.toString(),
      });
      return;
    }
  }

  if (params.channel === "EMAIL") {
    const resendKey = process.env.RESEND_API_KEY;
    if (resendKey) {
      await fetch("https://resend.com", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: process.env.MAIL_FROM || "MasomoDesk <noreply@osongotech.co.ke>",
          to: [params.destination],
          subject: "MasomoDesk Password Reset Code",
          text: message,
        }),
      });
      return;
    }
  }

  console.info(`[OTP-${params.channel}] To: ${params.destination} | Code: ${params.code}`);
}
