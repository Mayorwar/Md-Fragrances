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
  const [waSettings,setWaSettings]=useState({brandName:BRAND_CONFIG.name,whatsappNumber:BRAND_CONFIG.contact.whatsappNumber});

  useEffect(()=>{fetch("/api/settings").then(r=>r.json()).then(d=>{if(d.settings)setWaSettings({brandName:d.settings.brandName,whatsappNumber:d.settings.whatsappNumber})}).catch(()=>{});},[]);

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
            router.push(`/order-confirmation/${data.orderNumber}`);
          }, 1500);
        } else {
          setStatus("error");
          setErrorMessage(data.error || "Payment verification failed or transaction was abandoned.");
        }
      } catch (err) {
        setStatus("error");
        setErrorMessage("Network error verifying transaction.");
      }
    };

    verify();
  }, [reference, router]);

  return (
    <div className="max-w-md mx-auto my-16 p-8 bg-white border border-stone-200 rounded-xl shadow-clean text-center space-y-6">
      {status === "loading" && (
        <div className="space-y-4 py-8">
          <Loader2 className="w-12 h-12 text-brand animate-spin mx-auto" />
          <h2 className="text-xl font-bold text-stone-900">Verifying Payment...</h2>
          <p className="text-sm text-stone-500">
            Please wait while we confirm your transaction with Paystack. Do not refresh this page.
          </p>
        </div>
      )}

      {status === "success" && (
        <div className="space-y-4 py-8">
          <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto animate-in zoom-in" />
          <h2 className="text-xl font-bold text-stone-900">Payment Confirmed!</h2>
          <p className="text-sm text-stone-500">
            Redirecting to your order confirmation summary...
          </p>
        </div>
      )}

      {status === "error" && (
        <div className="space-y-4 py-4">
          <XCircle className="w-14 h-14 text-red-500 mx-auto" />
          <h2 className="text-xl font-bold text-stone-900">Payment Verification Failed</h2>
          <p className="text-sm text-stone-600">
            {errorMessage || "We could not verify this transaction."}
          </p>

          <div className="pt-4 flex flex-col gap-2">
            <Link
              href="/checkout"
              className="w-full py-2.5 px-4 bg-brand hover:bg-brand-hover text-white text-sm font-semibold rounded-md transition"
            >
              Try Checkout Again
            </Link>
            <a
              href={generatePaymentHelpWhatsAppUrl(waSettings.whatsappNumber,waSettings.brandName,reference||"")}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 px-4 bg-stone-100 hover:bg-stone-200 text-stone-800 text-sm font-medium rounded-md border border-stone-300 transition"
            >
              Contact Support on WhatsApp
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CheckoutVerifyPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-md mx-auto my-16 p-12 bg-white border border-stone-200 rounded-xl shadow-clean text-center">
          <Loader2 className="w-10 h-10 text-brand animate-spin mx-auto mb-3" />
          <p className="text-xs text-stone-500 font-semibold uppercase tracking-wider">
            Loading Payment Verification...
          </p>
        </div>
      }
    >
      <CheckoutVerifyContent />
    </Suspense>
  );
}
