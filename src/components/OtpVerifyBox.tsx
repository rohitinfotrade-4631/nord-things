"use client";

import React, { useState } from "react";
import { CheckCircle2, KeyRound, Send } from "lucide-react";

interface OtpVerifyBoxProps {
  phone: string;
  verified: boolean;
  onVerified: (verifiedPhone: string) => void;
}

export function OtpVerifyBox({ phone, verified, onVerified }: OtpVerifyBoxProps) {
  const [otpSent, setOtpSent] = useState(false);
  const [demoOtp, setDemoOtp] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const sendOtp = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send OTP");
        return;
      }
      setOtpSent(true);
      setDemoOtp(data.demoOtp || "");
    } catch {
      setError("Network error sending OTP");
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/otp", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid OTP");
        return;
      }
      onVerified(phone);
    } catch {
      setError("Network error verifying OTP");
    } finally {
      setLoading(false);
    }
  };

  if (verified) {
    return (
      <div className="p-3 rounded-xl bg-[#1E1612] border border-[#D4A857]/40 flex items-center justify-between text-xs">
        <span className="inline-flex items-center gap-2 text-[#F3E6CE]">
          <CheckCircle2 className="w-4 h-4 text-[#D4A857]" />
          Phone verified via 4-digit OTP ({phone})
        </span>
      </div>
    );
  }

  return (
    <div className="p-4 rounded-2xl bg-[#1E1612]/60 border border-[#D4A857]/25 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-[#D4A857]">
          <KeyRound className="w-3.5 h-3.5" />
          4-Digit Phone OTP Verification
        </span>
        <button
          type="button"
          disabled={loading || phone.replace(/\s+/g, "").length < 8}
          onClick={sendOtp}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#D4A857] text-[#070606] text-[10px] font-semibold uppercase tracking-[0.14em] hover:bg-[#F3E6CE] disabled:opacity-45 cursor-pointer"
        >
          <Send className="w-3 h-3" />
          {otpSent ? "Resend OTP" : "Send 4-Digit OTP"}
        </button>
      </div>

      {otpSent && (
        <div className="space-y-2.5">
          {demoOtp && (
            <p className="text-[11px] text-[#F3E6CE] bg-[#070606]/70 px-3 py-1.5 rounded-lg border border-[#D4A857]/20">
              Demo SMS Code: <strong className="text-[#D4A857] tracking-widest">{demoOtp}</strong>
            </p>
          )}
          <div className="flex gap-2">
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
              placeholder="Enter 4-digit OTP"
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#070606] border border-[#D4A857]/25 text-sm tracking-[0.3em] text-center text-[#F7F3EB] focus:outline-none focus:border-[#D4A857]"
            />
            <button
              type="button"
              disabled={loading || code.length !== 4}
              onClick={verifyOtp}
              className="px-5 py-2.5 rounded-xl bg-[#F3E6CE] text-[#070606] text-xs font-semibold uppercase tracking-[0.16em] disabled:opacity-45 cursor-pointer"
            >
              Verify
            </button>
          </div>
        </div>
      )}

      {error && <p className="text-xs text-rose-300">{error}</p>}
    </div>
  );
}
