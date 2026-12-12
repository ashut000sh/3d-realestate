// The two payment gateways, behind the same small interface:
//   start({ reference, amount, name, returnPath, customer })  -> what the browser must do next
//   check(...)                                                -> { status, transactionId }
// status: "completed" | "pending" | "failed". Amounts are in rupees here.
// Docs: Khalti ePayment (KPG-2) https://docs.khalti.com/khalti-epayment/
//       eSewa ePay v2        https://developer.esewa.com.np/pages/Epay
import crypto from "node:crypto";
import { env } from "../../config/env.js";
import { httpError } from "../../middleware/errorHandler.js";

const TIMEOUT_MS = 15_000;

async function fetchJson(url, options) {
  let res;
  try {
    res = await fetch(url, { ...options, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch {
    throw httpError(502, "The payment service didn't answer. Please try again in a minute");
  }
  const data = await res.json().catch(() => null);
  return { ok: res.ok, status: res.status, data };
}

// ---- Khalti ------------------------------------------------------------------------------
// 1) POST epayment/initiate/ -> { pidx, payment_url }. Send the browser to payment_url.
// 2) Khalti sends the browser back to return_url?pidx=...&status=...
// 3) POST epayment/lookup/ { pidx } is the only answer we trust.

export const khalti = {
  enabled: () => Boolean(env.KHALTI_SECRET_KEY),

  async start({ purchaseOrderId, amount, name, returnUrl, customer }) {
    const { ok, data } = await fetchJson(`${env.KHALTI_API_URL}/epayment/initiate/`, {
      method: "POST",
      headers: {
        Authorization: `Key ${env.KHALTI_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        return_url: returnUrl,
        website_url: env.CLIENT_URL,
        amount: Math.round(amount * 100), // paisa
        purchase_order_id: purchaseOrderId,
        purchase_order_name: name,
        customer_info: customer,
      }),
    });
    if (!ok || !data?.pidx || !data?.payment_url) {
      console.warn("Khalti initiate failed:", JSON.stringify(data));
      throw httpError(502, "Khalti couldn't start the payment. Please try again");
    }
    return { reference: data.pidx, redirectUrl: data.payment_url };
  },

  // expectedAmount in rupees. Anything but an exact, completed match is not "completed".
  async check(pidx, expectedAmount) {
    const { data } = await fetchJson(`${env.KHALTI_API_URL}/epayment/lookup/`, {
      method: "POST",
      headers: {
        Authorization: `Key ${env.KHALTI_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ pidx }),
    });
    // Khalti answers cancelled/expired payments with HTTP 400 but still sends a status,
    // so the status is what counts, not the HTTP code.
    if (!data?.status) {
      console.warn("Khalti lookup failed:", JSON.stringify(data));
      throw httpError(502, "Couldn't check the payment with Khalti. Please try again");
    }
    if (data.status === "Completed") {
      if (Number(data.total_amount) !== Math.round(expectedAmount * 100) || data.refunded) {
        return { status: "failed", transactionId: data.transaction_id ?? null };
      }
      return { status: "completed", transactionId: data.transaction_id ?? null };
    }
    if (data.status === "Pending" || data.status === "Initiated") return { status: "pending" };
    return { status: "failed" }; // Expired, User canceled, Refunded, Partially Refunded...
  },
};

// ---- eSewa -------------------------------------------------------------------------------
// 1) The browser POSTs a signed form to ESEWA_FORM_URL (we hand it the fields).
// 2) eSewa sends it to success_url?data=<base64 JSON with its own signature>.
// 3) We check that signature AND ask the status API; both must say COMPLETE.

// HMAC-SHA256 over "field=value,field=value" in the order of signed_field_names, base64.
export function esewaSignature(values, signedFieldNames, secret = env.ESEWA_SECRET_KEY) {
  const message = signedFieldNames
    .split(",")
    .map((field) => `${field}=${values[field]}`)
    .join(",");
  return crypto.createHmac("sha256", secret).update(message).digest("base64");
}

// eSewa writes amounts like "1,500.0": compare as numbers
const esewaAmount = (value) => Number(String(value).replace(/,/g, ""));

export const esewa = {
  enabled: () => Boolean(env.ESEWA_PRODUCT_CODE && env.ESEWA_SECRET_KEY),

  // Nothing to call: the transaction_uuid is ours, the form is signed here.
  start({ reference, amount, successUrl, failureUrl }) {
    const fields = {
      amount: String(amount),
      tax_amount: "0",
      total_amount: String(amount),
      transaction_uuid: reference,
      product_code: env.ESEWA_PRODUCT_CODE,
      product_service_charge: "0",
      product_delivery_charge: "0",
      success_url: successUrl,
      failure_url: failureUrl,
      signed_field_names: "total_amount,transaction_uuid,product_code",
    };
    fields.signature = esewaSignature(fields, fields.signed_field_names);
    return { reference, form: { action: env.ESEWA_FORM_URL, fields } };
  },

  // Reads eSewa's ?data= answer. Throws 400 if it was changed on the way.
  readReturn(data) {
    let decoded;
    try {
      decoded = JSON.parse(Buffer.from(String(data), "base64").toString("utf8"));
    } catch {
      throw httpError(400, "That payment answer can't be read");
    }
    const fields = decoded?.signed_field_names;
    if (typeof fields !== "string" || !fields.includes("transaction_uuid")) {
      throw httpError(400, "That payment answer can't be read");
    }
    const expected = esewaSignature(decoded, fields);
    const given = String(decoded.signature ?? "");
    const same =
      expected.length === given.length &&
      crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(given));
    if (!same) throw httpError(400, "That payment answer was not signed by eSewa");
    return decoded; // { transaction_uuid, total_amount, status, transaction_code, ... }
  },

  async check(reference, expectedAmount) {
    const url = new URL(env.ESEWA_STATUS_URL);
    url.searchParams.set("product_code", env.ESEWA_PRODUCT_CODE);
    url.searchParams.set("total_amount", String(expectedAmount));
    url.searchParams.set("transaction_uuid", reference);
    const { data } = await fetchJson(url, { method: "GET" });
    if (!data?.status) {
      console.warn("eSewa status failed:", JSON.stringify(data));
      throw httpError(502, "Couldn't check the payment with eSewa. Please try again");
    }
    if (data.status === "COMPLETE") {
      if (esewaAmount(data.total_amount) !== Number(expectedAmount)) return { status: "failed" };
      return { status: "completed", transactionId: data.ref_id ?? null };
    }
    if (data.status === "PENDING" || data.status === "AMBIGUOUS") return { status: "pending" };
    return { status: "failed" }; // NOT_FOUND, CANCELED, FULL_REFUND, PARTIAL_REFUND
  },
};
