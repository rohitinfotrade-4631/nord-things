import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      return NextResponse.json(
        { error: "Razorpay credentials are not configured on the server." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const amount = Math.round(Number(body.amount || 0));
    const currency = String(body.currency || "INR").toUpperCase();
    const receipt = String(body.receipt || `rcpt_nt_${Date.now()}`).slice(0, 40);

    if (!Number.isFinite(amount) || amount < 100) {
      return NextResponse.json(
        { error: "Amount must be at least 100 paise (₹1.00)." },
        { status: 400 }
      );
    }

    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const order = await razorpay.orders.create({
      amount,
      currency,
      receipt,
      notes: typeof body.notes === "object" && body.notes ? body.notes : undefined,
    });

    return NextResponse.json({
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      key_id: keyId,
    });
  } catch (err: unknown) {
    const statusCode =
      typeof err === "object" && err !== null && "statusCode" in err
        ? Number((err as { statusCode?: number }).statusCode)
        : 500;
    const message =
      typeof err === "object" &&
      err !== null &&
      "error" in err &&
      typeof (err as { error?: { description?: string } }).error?.description === "string"
        ? (err as { error: { description: string } }).error.description
        : err instanceof Error
          ? err.message
          : "Failed to create Razorpay order";

    return NextResponse.json(
      { error: message },
      { status: statusCode === 401 ? 401 : 500 }
    );
  }
}
