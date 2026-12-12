// Sends the one-time code email: "verify" after signup, "reset" for a forgotten password.
// In development the code is ALSO printed in the server console, so nobody needs email set up
// to test signup or password reset.
import { LIMITS } from "@realestate/shared";
import { env } from "../../config/env.js";
import { emailLayout, sendMail } from "../../utils/mailer.js";

const WORDING = {
  verify: {
    subject: "Your Aawas verification code",
    intro: "Your verification code is:",
    ignore: "If you did not sign up for Aawas, you can ignore this email.",
  },
  reset: {
    subject: "Reset your Aawas password",
    intro: "Use this code to choose a new password:",
    ignore:
      "If you did not ask to reset your password, you can ignore this email. Your password stays the same.",
  },
};

function textBody(code, words) {
  return [
    `${words.intro} ${code}`,
    "",
    `It expires in ${LIMITS.OTP_EXPIRY_MINUTES} minutes.`,
    words.ignore,
  ].join("\n");
}

function htmlBody(code, words) {
  return emailLayout(`          <p style="margin:0 0 16px;font-size:15px">${words.intro}</p>
          <p style="margin:0 0 16px;font-size:32px;font-weight:bold;letter-spacing:8px;color:#1d5b4c">${code}</p>
          <p style="margin:0 0 8px;font-size:14px;color:#6c7470">It expires in ${LIMITS.OTP_EXPIRY_MINUTES} minutes.</p>
          <p style="margin:0;font-size:14px;color:#6c7470">${words.ignore}</p>`);
}

// Never throws: if email is down the user can press "Resend".
export async function sendOtpEmail(to, code, purpose = "verify") {
  const words = WORDING[purpose];
  if (env.NODE_ENV !== "production") console.log(`[OTP ${purpose}] ${to} -> ${code}`);
  await sendMail({
    to,
    subject: words.subject,
    text: textBody(code, words),
    html: htmlBody(code, words),
  });
}
