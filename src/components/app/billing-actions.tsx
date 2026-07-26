"use client";
import { useState } from "react";

interface BillingActionsProps {
  configured: boolean;
  subscriptionActive: boolean;
}

export function BillingActions({ configured, subscriptionActive }: BillingActionsProps) {
  const [error, setError] = useState("");

  const handleCheckout = async () => {
    try {
      const res = await fetch("/api/stripe/checkout", { method: "POST" });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        setError(data.error ?? "Checkout failed");
      }
    } catch {
      setError("Network error");
    }
  };

  const handlePortal = async () => {
    try {
      const res = await fetch("/api/stripe/portal", { method: "POST" });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        setError(data.error ?? "Portal request failed");
      }
    } catch {
      setError("Network error");
    }
  };

  if (!configured) {
    return (
      <p className="text-sm italic text-muted-foreground">
        Stripe billing is disabled. Configure STRIPE_SECRET_KEY and STRIPE_PRICE_ID in .env to enable.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {subscriptionActive ? (
        <button onClick={handlePortal} className="bg-primary text-primary-foreground rounded-md px-4 py-2 text-sm">
          Manage Billing in Stripe Portal
        </button>
      ) : (
        <button onClick={handleCheckout} className="bg-primary text-primary-foreground rounded-md px-4 py-2 text-sm">
          Start Subscription
        </button>
      )}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
