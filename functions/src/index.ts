import { onDocumentCreated } from "firebase-functions/v2/firestore";
import * as logger from "firebase-functions/logger";
import { defineSecret, defineString } from "firebase-functions/params";
import * as admin from "firebase-admin";
import * as nodemailer from "nodemailer";
import { escapeHtml } from "./orderEmails";

// Initialize Firebase Admin SDK
admin.initializeApp();

export {
  createCheckoutSession,
  createCheckoutSessionStaging,
  getCheckoutSession,
  getCheckoutSessionStaging,
  stripeWebhook,
  stripeWebhookStaging,
} from "./stripe";

export { tastemonialsApi } from "./tastemonials";

// Parameterized configuration
const smtpUriSecretParam = defineSecret("SMTP_CONNECTION_URI");

const defaultFromParam = defineString("DEFAULT_FROM", {
  default: "LOUBites <mail@loubites.ca>",
  description: "Default sender email address and display name"
});

const defaultReplyToParam = defineString("DEFAULT_REPLY_TO", {
  default: "loubites.ca@gmail.com",
  description: "Default reply-to email address"
});

export function sanitizeHeaderValue(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\r\n\0]+/g, " ").trim();
}

// Lazy Transporter Cache
let cachedTransporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter {
  if (!cachedTransporter) {
    let secretVal = "";
    try {
      secretVal = smtpUriSecretParam.value() || "";
    } catch {
      secretVal = "";
    }
    const uri = (process.env.SMTP_CONNECTION_URI || secretVal).trim();
    if (!uri) {
      throw new Error("SMTP_CONNECTION_URI configuration is not defined");
    }
    cachedTransporter = nodemailer.createTransport(uri);
  }
  return cachedTransporter;
}

/**
 * Cloud Function: processMailQueue
 * Trigger: Firestore onDocumentCreated on "mail/{mailId}"
 * Description: Self-managed transactional email delivery using Mailgun SMTP and Nodemailer.
 */
export const processMailQueue = onDocumentCreated(
  {
    document: "mail/{mailId}",
    region: "us-central1",
    retry: true,
    cpu: "gcf_gen1",
    timeoutSeconds: 60,
    maxInstances: 10,
    secrets: [smtpUriSecretParam]
  },
  async (event) => {
    const snap = event.data;
    if (!snap) {
      logger.warn("Received empty document snapshot, skipping.");
      return;
    }

    const data = snap.data();
    const mailId = event.params.mailId;

    // Guard against duplicate processing
    if (data.delivery?.state === "SUCCESS") {
      logger.info(`Mail item ${mailId} was already delivered successfully. Skipping.`);
      return;
    }

    const attempts = (data.delivery?.attempts || 0) + 1;
    const startTime = admin.firestore.Timestamp.now();

    // Mark as PENDING
    await snap.ref.update({
      "delivery.state": "PENDING",
      "delivery.startTime": startTime,
      "delivery.attempts": attempts
    });

    try {
      const transporter = getTransporter();

      const defaultFrom = defaultFromParam.value() || "LOUBites <mail@loubites.ca>";
      const defaultReplyTo = defaultReplyToParam.value() || "loubites.ca@gmail.com";

      const rawAttachments = Array.isArray(data.message?.attachments)
        ? data.message.attachments
        : [];
      const attachments: NonNullable<
        nodemailer.SendMailOptions["attachments"]
      > = rawAttachments
          .filter(
            (att: any) =>
              att &&
              typeof att.filename === "string" &&
              typeof att.content === "string"
          )
          .map((att: any) => ({
            filename: att.filename,
            content:
              att.encoding === "base64"
                ? Buffer.from(att.content, "base64")
                : att.content,
            contentType:
              typeof att.contentType === "string"
                ? att.contentType
                : undefined,
          }));

      const sanitizedTo = Array.isArray(data.to)
        ? data.to
            .map((entry: unknown) => sanitizeHeaderValue(entry))
            .filter(Boolean)
        : sanitizeHeaderValue(data.to);

      const mailOptions: nodemailer.SendMailOptions = {
        from: sanitizeHeaderValue(defaultFrom) || "LOUBites <mail@loubites.ca>",
        to: sanitizedTo,
        replyTo: sanitizeHeaderValue(data.replyTo || defaultReplyTo),
        subject:
          sanitizeHeaderValue(data.message?.subject) ||
          "New Notification from LOUBites",
        text: data.message?.text,
        html: data.message?.html,
        ...(attachments.length > 0 ? { attachments } : {}),
      };

      logger.info(`Sending email ${mailId} to ${JSON.stringify(data.to)} via Mailgun...`);
      const info = await transporter.sendMail(mailOptions);
      logger.info(`Email ${mailId} sent successfully! MessageId: ${info.messageId}`);

      // Record successful delivery
      await snap.ref.update({
        "delivery.state": "SUCCESS",
        "delivery.endTime": admin.firestore.Timestamp.now(),
        "delivery.info": {
          messageId: info.messageId,
          response: info.response,
          accepted: info.accepted,
          rejected: info.rejected
        },
        "delivery.error": null
      });
    } catch (error: any) {
      logger.error(`Error sending email ${mailId}:`, error);

      await snap.ref.update({
        "delivery.state": "ERROR",
        "delivery.endTime": admin.firestore.Timestamp.now(),
        "delivery.error": error.message || String(error)
      });

      // Retry up to 3 times before abandoning
      if (attempts < 3) {
        throw error;
      }
    }
  }
);

/**
 * Cloud Function: onWaitlistCreated
 * Trigger: Firestore onDocumentCreated on "waitlist/{entryId}"
 * Description: Queues sanitized bakery notification emails server-side so /mail stays locked from public clients.
 */
export const onWaitlistCreated = onDocumentCreated(
  {
    document: "waitlist/{entryId}",
    region: "us-central1",
    retry: true,
    cpu: "gcf_gen1",
    timeoutSeconds: 30,
    maxInstances: 10,
  },
  async (event) => {
    const snap = event.data;
    if (!snap) return;

    const data = snap.data() || {};
    if (data.notified === true) return;

    const name = sanitizeHeaderValue(data.name) || "Cookie Enthusiast";
    const email = sanitizeHeaderValue(data.email);
    const craving =
      sanitizeHeaderValue(data.craving) || "Brown Butter Chocolate Chip";
    const newsletterSubscribed = data.newsletter === true;
    const timestampIso = new Date().toISOString();

    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safeCraving = escapeHtml(craving);

    const mailDoc = {
      to: "loubites.ca@gmail.com",
      ...(email ? { replyTo: email } : {}),
      message: {
        subject: `New LOUBites VIP Reservation: ${name} (${craving})`,
        text: [
          "New VIP reservation submitted on LOUBites.ca:",
          "",
          `Name: ${name}`,
          `Email: ${email || "Not provided"}`,
          `Favorite Flavor: ${craving}`,
          `Newsletter Opt-In: ${newsletterSubscribed ? "Yes" : "No"}`,
          `Timestamp: ${timestampIso}`,
        ].join("\n"),
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 580px; margin: 0 auto; background-color: #1b120c; color: #fbf7ee; padding: 36px 28px; border-radius: 14px; border: 1px solid #d4a373;">
            <h2 style="margin: 0 0 8px 0; color: #d4a373; font-family: Georgia, serif; font-size: 24px;">New VIP Waitlist RSVP</h2>
            <p style="margin: 0 0 24px 0; color: #ede0d4; font-size: 15px; line-height: 1.5;">A new cookie enthusiast just reserved their spot for Batch #01:</p>
            <div style="background-color: rgba(255, 255, 255, 0.04); border-left: 4px solid #d4a373; border-radius: 6px; padding: 18px; margin-bottom: 24px;">
              <table style="width: 100%; border-collapse: collapse; font-size: 15px;">
                <tr>
                  <td style="padding: 6px 0; color: #9c8a78; width: 130px;">Name:</td>
                  <td style="padding: 6px 0; color: #fbf7ee; font-weight: 600;">${safeName}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #9c8a78;">Email:</td>
                  <td style="padding: 6px 0;">${
                    email
                      ? `<a href="mailto:${safeEmail}" style="color: #d4a373; text-decoration: underline;">${safeEmail}</a>`
                      : "Not provided"
                  }</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #9c8a78;">Selected Flavor:</td>
                  <td style="padding: 6px 0; color: #fefae0; font-weight: 600;">${safeCraving}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #9c8a78;">Newsletter:</td>
                  <td style="padding: 6px 0; color: #fefae0; font-weight: 600;">${newsletterSubscribed ? "Subscribed" : "Not Subscribed"}</td>
                </tr>
              </table>
            </div>
            <p style="margin: 0; font-size: 12px; color: #7f6e60; border-top: 1px solid rgba(212, 163, 115, 0.2); padding-top: 16px;">
              LOUBites Atelier • <a href="https://loubites.ca" style="color: #d4a373; text-decoration: none;">LOUBites.ca</a> • Inquiries to info@loubites.ca
            </p>
          </div>
        `,
      },
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    await admin.firestore().collection("mail").add(mailDoc);
    await snap.ref.update({
      notified: true,
      notifiedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  }
);

