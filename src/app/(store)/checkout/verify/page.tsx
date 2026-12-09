"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, CheckCircle2, XCircle } from "lucide-react";
import { BRAND_CONFIG } from "@/config/brand";
import { generatePaymentHelpWhatsAppUrl } from "@/lib/whatsapp";

function CheckoutVerifyContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const reference = searchParams.get("reference");

  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [waSettings, setWaSettings] = useState({
    brandName: BRAND_CONFIG.name,
    whatsappNumber: BRAND_CONFIG.contact.whatsappNumber,
  });

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => {
        if (d.settings) {
          setWaSettings({
            brandName: d.settings.brandName,
            whatsappNumber: d.settings.whatsappNumber,
          });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!reference) {
      setStatus("error");
      setErrorMessage("No payment reference found.");
      return;
    }

    const verify = async () => {
      try {
        const res = await fetch(`/api/paystack/verify?reference=${encodeURIComponent(reference)}`);
        const data = await res.json();

        if (res.ok && data.success) {
          setStatus("success");
          setTimeout(() => {
            router.push(`/order-confirmation/${encodeURIComponent(data.orderNumber)}`);
          }, 1500);
        } else {
          setStatus("error");
          setErrorMessage(data.error || "Payment verification failed or transaction was abandoned.");
        }
      } catch {
        setStatus("error");
        setErrorMessage("Network error verifying transaction.");
      }
    };

    verify();
  }, [reference, router]);

  return (
    <div className="max-w-md mx-auto my-16 px-4">
      <div className="p-8 liquid-glass rounded-3xl text-center space-y-6">
        {status === "loading" && (
          <div className="space-y-4 py-6">
            <Loader2 className="w-12 h-12 text-brand animate-spin mx-auto" />
            <h1 className="text-xl font-bold text-stone-900">Verifying Payment...</h1>
            <p className="text-sm text-stone-600">
              Please wait while we confirm your transaction. Do not refresh this page.
            </p>
          </div>
        )}

        {status === "success" && (
          <div className="space-y-4 py-6">
            <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
            <h1 className="text-xl font-bold text-stone-900">Payment Confirmed!</h1>
            <p className="text-sm text-stone-600">
              Redirecting to your order confirmation summary...
            </p>
          </div>
        )}

        {status === "error" && (
          <div className="space-y-4 py-4">
            <XCircle className="w-14 h-14 text-red-500 mx-auto" />
            <h1 className="text-xl font-bold text-stone-900">Payment Verification Failed</h1>
            <p className="text-sm text-stone-600">
              {errorMessage || "We could not verify this transaction."}
            </p>

            <div className="pt-4 flex flex-col gap-2.5">
              <Link
                href="/checkout"
                className="w-full py-3 px-4 liquid-glass-button text-white text-sm font-semibold rounded-full transition"
              >
                Try Checkout Again
              </Link>
              <a
                href={generatePaymentHelpWhatsAppUrl(
                  waSettings.whatsappNumber,
                  waSettings.brandName,
                  reference || ""
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-4 liquid-glass-pill text-stone-800 hover:text-brand text-sm font-semibold rounded-full transition"
              >
                Contact Support on WhatsApp
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function CheckoutVerifyPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-md mx-auto my-16 px-4">
          <div className="p-12 liquid-glass rounded-3xl text-center">
            <Loader2 className="w-10 h-10 text-brand animate-spin mx-auto mb-3" />
            <p className="text-xs text-stone-500 font-semibold uppercase tracking-wider">
              Loading Payment Verification...
            </p>
          </div>
        </div>
      }
    >
      <CheckoutVerifyContent />
    </Suspense>
  );
}
