import { contactRecipients } from "./contact-routing";
import {
  contactEmailHtml,
  contactEmailSubject,
  contactEmailText,
  type ContactEmailPayload,
} from "./contact-template";

const DEFAULT_FROM_EMAIL = "noreply@bucc.qa";
const DEFAULT_FROM = `Back Up Construction <${DEFAULT_FROM_EMAIL}>`;
const RESEND_TIMEOUT_MS = 15000;

export type ContactEmailErrorCode = "not_configured" | "rejected" | "network";

export class ContactEmailError extends Error {
  constructor(
    message: string,
    public readonly code: ContactEmailErrorCode,
  ) {
    super(message);
    this.name = "ContactEmailError";
  }
}

function mailbox(value: string) {
  const angled = value.match(/<([^>]+)>/);
  return (angled?.[1] || value).trim().toLowerCase();
}

function fromAddress(recipients: string[]) {
  const configured = process.env.CONTACT_FROM_EMAIL?.trim();
  let from = DEFAULT_FROM;
  if (configured && /<[^@\s>]+@[^@\s>]+\.[^@\s>]+>/.test(configured)) {
    from = configured;
  } else if (configured && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(configured)) {
    from = `Back Up Construction <${configured}>`;
  }

  const fromEmail = mailbox(from);
  if (recipients.some((recipient) => mailbox(recipient) === fromEmail)) {
    return DEFAULT_FROM;
  }
  return from;
}

function resendDetail(body: string) {
  try {
    const parsed = JSON.parse(body) as { message?: string };
    return parsed.message?.trim() || body;
  } catch {
    return body;
  }
}

async function sendWithResend(payload: ContactEmailPayload) {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) return false;

  const recipients = contactRecipients(payload.subject);
  const attachments = (payload.attachments || []).map((item) => ({
    filename: item.filename,
    content: item.content.toString("base64"),
    content_type: item.contentType,
  }));

  let response: Response;
  try {
    response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddress(recipients),
        to: recipients,
        reply_to: payload.email,
        subject: contactEmailSubject(payload),
        html: contactEmailHtml(payload),
        text: contactEmailText(payload),
        ...(attachments.length ? { attachments } : {}),
      }),
      signal: AbortSignal.timeout(RESEND_TIMEOUT_MS),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Resend request failed.";
    throw new ContactEmailError(message, "network");
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new ContactEmailError(resendDetail(detail) || "Resend rejected the email.", "rejected");
  }
  return true;
}

async function sendWithSmtp(payload: ContactEmailPayload) {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  if (!host || !user || !pass) return false;

  try {
    const nodemailer = (await import("nodemailer")).default;
    const recipients = contactRecipients(payload.subject);
    const port = Number(process.env.SMTP_PORT || 587);
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });

    await transporter.sendMail({
      from: fromAddress(recipients),
      to: recipients,
      replyTo: `${payload.name} <${payload.email}>`,
      subject: contactEmailSubject(payload),
      html: contactEmailHtml(payload),
      text: contactEmailText(payload),
      attachments: (payload.attachments || []).map((item) => ({
        filename: item.filename,
        content: item.content,
        contentType: item.contentType,
      })),
    });
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : "SMTP delivery failed.";
    throw new ContactEmailError(message, "network");
  }
}

export async function sendContactEmail(payload: ContactEmailPayload) {
  if (!contactRecipients(payload.subject).length) {
    throw new ContactEmailError("Contact recipients are not set.", "not_configured");
  }
  if (await sendWithResend(payload)) return;
  if (await sendWithSmtp(payload)) return;
  throw new ContactEmailError("Email is not configured.", "not_configured");
}
