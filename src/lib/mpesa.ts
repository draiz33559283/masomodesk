import { z } from "zod";

const mpesaEnvSchema = z.object({
  MPESA_ENV: z.enum(["sandbox", "production"]).default("sandbox"),
  MPESA_CONSUMER_KEY: z.string().min(1),
  MPESA_CONSUMER_SECRET: z.string().min(1),
  MPESA_SHORTCODE: z.string().min(5),
  MPESA_PASSKEY: z.string().min(1),
  MPESA_CALLBACK_BASE_URL: z.string().url(),
  MPESA_CALLBACK_SECRET: z.string().min(16),
});

export function getMpesaConfig() {
  const env = mpesaEnvSchema.parse(process.env);
  const baseUrl =
    env.MPESA_ENV === "production"
      ? "https://safaricom.co.ke"
      : "https://safaricom.co.ke";
  return { ...env, baseUrl };
}

export function normalizeKenyanMsisdn(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("254") && digits.length === 12) return digits;
  if ((digits.startsWith("07") || digits.startsWith("01")) && digits.length === 10) {
    return `254${digits.slice(1)}`;
  }
  if ((digits.startsWith("7") || digits.startsWith("1")) && digits.length === 9) {
    return `254${digits}`;
  }
  throw new Error("Invalid Kenyan phone number format");
}

export async function getDarajaAccessToken(): Promise<string> {
  const { baseUrl, MPESA_CONSUMER_KEY, MPESA_CONSUMER_SECRET } = getMpesaConfig();
  const auth = Buffer.from(`${MPESA_CONSUMER_KEY}:${MPESA_CONSUMER_SECRET}`).toString("base64");

  const res = await fetch(`${baseUrl}/oauth/v1/generate?grant_type=client_credentials`, {
    method: "GET",
    headers: { Authorization: `Basic ${auth}` },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Daraja OAuth failed: ${res.status}`);
  }
  const data = (await res.json()) as { access_token: string };
  return data.access_token;
}

export function getDarajaTimestamp(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const eat = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  return (
    eat.getUTCFullYear() +
    pad(eat.getUTCMonth() + 1) +
    pad(eat.getUTCDate()) +
    pad(eat.getUTCHours()) +
    pad(eat.getUTCMinutes()) +
    pad(eat.getUTCSeconds())
  );
}

export async function initiateStkPush(params: {
  phone: string;
  amountKes: number;
  accountReference: string;
  transactionDesc: string;
}) {
  const cfg = getMpesaConfig();
  const token = await getDarajaAccessToken();
  const timestamp = getDarajaTimestamp();
  const password = Buffer.from(`${cfg.MPESA_SHORTCODE}${cfg.MPESA_PASSKEY}${timestamp}`).toString("base64");
  const msisdn = normalizeKenyanMsisdn(params.phone);

  const callbackUrl = `${cfg.MPESA_CALLBACK_BASE_URL}/api/payments/mpesa/callback?token=${encodeURIComponent(cfg.MPESA_CALLBACK_SECRET)}`;

  const payload = {
    BusinessShortCode: cfg.MPESA_SHORTCODE,
    Password: password,
    Timestamp: timestamp,
    TransactionType: "CustomerPayBillOnline",
    Amount: Math.round(params.amountKes),
    PartyA: msisdn,
    PartyB: cfg.MPESA_SHORTCODE,
    PhoneNumber: msisdn,
    CallBackURL: callbackUrl,
    AccountReference: params.accountReference.slice(0, 12),
    TransactionDesc: params.transactionDesc.slice(0, 13),
  };

  const res = await fetch(`${cfg.baseUrl}/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json();
  if (!res.ok || data.ResponseCode !== "0") {
    throw new Error(data.errorMessage || data.ResponseDescription || "STK Push rejected");
  }

  return data as {
    MerchantRequestID: string;
    CheckoutRequestID: string;
    ResponseCode: string;
    ResponseDescription: string;
    CustomerMessage: string;
  };
}
