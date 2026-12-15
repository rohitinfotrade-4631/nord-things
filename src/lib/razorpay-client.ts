"use client";

export interface RazorpaySuccessResult {
  verified: boolean;
  order_id: string;
  payment_id: string;
}

interface RazorpayCheckoutOptions {
  amountInRupees: number;
  receipt?: string;
  description?: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  notes?: Record<string, string>;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: (resp: Record<string, unknown>) => void) => void;
    };
  }
}

export function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(true), { once: true });
      existing.addEventListener("error", () => resolve(false), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export async function openRazorpayCheckout(
  opts: RazorpayCheckoutOptions
): Promise<RazorpaySuccessResult> {
  const amountPaise = Math.round(Number(opts.amountInRupees || 0) * 100);
  if (amountPaise < 100) {
    throw new Error("Minimum payable amount is ₹1.");
  }

  const loaded = await loadRazorpayScript();
  if (!loaded || !window.Razorpay) {
    throw new Error("Unable to load Razorpay Checkout SDK. Check your connection.");
  }

  const orderRes = await fetch("/api/create-order", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      amount: amountPaise,
      currency: "INR",
      receipt: opts.receipt || `rcpt_${Date.now()}`,
      notes: opts.notes,
    }),
  });

  const orderData = await orderRes.json();
  if (!orderRes.ok || !orderData.order_id) {
    throw new Error(orderData.error || "Failed to initialize Razorpay order.");
  }

  const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || orderData.key_id;
  if (!keyId) {
    throw new Error("Razorpay public key is not configured.");
  }

  return new Promise<RazorpaySuccessResult>((resolve, reject) => {
    const rzp = new window.Razorpay!({
      key: keyId,
      amount: orderData.amount,
      currency: orderData.currency || "INR",
      name: "NORD THINGS",
      description: opts.description || "Nord Things Hospitality Payment",
      order_id: orderData.order_id,
      prefill: {
        name: opts.customerName || "",
        contact: opts.customerPhone || "",
        email: opts.customerEmail || "",
      },
      theme: {
        color: "#D4A857",
      },
      modal: {
        ondismiss: () => {
          reject(new Error("Payment cancelled by user."));
        },
      },
      handler: async (response: {
        razorpay_order_id?: string;
        razorpay_payment_id?: string;
        razorpay_signature?: string;
      }) => {
        try {
          const verifyRes = await fetch("/api/verify-payment", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }),
          });
          const verifyData = await verifyRes.json();
          if (!verifyRes.ok || !verifyData.verified) {
            reject(new Error(verifyData.error || "Payment signature verification failed."));
            return;
          }
          resolve({
            verified: true,
            order_id: verifyData.order_id,
            payment_id: verifyData.payment_id,
          });
        } catch (err) {
          reject(err instanceof Error ? err : new Error("Verification request failed."));
        }
      },
    });

    rzp.on("payment.failed", (resp: Record<string, unknown>) => {
      const errObj = resp.error as { description?: string } | undefined;
      reject(new Error(errObj?.description || "Razorpay payment failed."));
    });

    rzp.open();
  });
}
