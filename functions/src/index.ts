import { onDocumentCreated } from "firebase-functions/v2/firestore";
import * as logger from "firebase-functions/logger";
import { defineString } from "firebase-functions/params";
import * as admin from "firebase-admin";
import * as nodemailer from "nodemailer";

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
const smtpUriParam = defineString("SMTP_CONNECTION_URI", {
  description:
    "Outbound SMTP connection URI (e.g. smtps://user:password@smtp.mailgun.org:465)",
});

const defaultFromParam = defineString("DEFAULT_FROM", {
  default: "LOUBites <mail@loubites.ca>",
  description: "Default sender email address and display name"
});

const defaultReplyToParam = defineString("DEFAULT_REPLY_TO", {
  default: "loubites.ca@gmail.com",
  description: "Default reply-to email address"
});

// Lazy Transporter Cache
let cachedTransporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter {
  if (!cachedTransporter) {
    const uri = process.env.SMTP_CONNECTION_URI || smtpUriParam.value();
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
    maxInstances: 10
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

      const mailOptions: nodemailer.SendMailOptions = {
        from: data.from || defaultFrom,
        to: data.to,
        replyTo: data.replyTo || defaultReplyTo,
        subject: data.message?.subject || "New Notification from LOUBites",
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

