import { prisma } from "@/lib/db";
import { getSessionPractice, getSessionRole } from "@/lib/tenant";
import { isStripeConfigured } from "@/lib/stripe";
import { BillingActions } from "@/components/app/billing-actions";

export default async function SettingsPage() {
  const practiceId = await getSessionPractice();
  const role = await getSessionRole();

  const practice = await prisma.practice.findUnique({ where: { id: practiceId } });
  const subscription = await prisma.subscription.findUnique({ where: { practiceId } });

  const configured = isStripeConfigured();
  const subscriptionActive = !!subscription?.stripeSubscriptionId && (
    subscription.status === "active" || subscription.status === "trialing"
  );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Settings</h1>
      <div className="bg-card rounded-xl p-4 shadow-sm max-w-md">
        <h2 className="text-lg font-semibold mb-2">Practice</h2>
        <p className="text-sm text-muted-foreground">{practice?.name}</p>
      </div>
      <div className="bg-card rounded-xl p-4 shadow-sm max-w-md">
        <h2 className="text-lg font-semibold mb-2">Billing</h2>
        <p className="text-sm text-muted-foreground mb-2">
          Status: {subscription?.status === "active" ? "Active" : subscription?.status === "trialing" ? "Trialing" : "Inactive"}
        </p>
        {(role === "OWNER" || role === "ADMIN") ? (
          <BillingActions configured={configured} subscriptionActive={subscriptionActive} />
        ) : (
          <p className="text-sm text-muted-foreground">
            {subscriptionActive
              ? "Billing is active. Contact owner/admin to manage."
              : "Billing is inactive. Contact owner/admin to start subscription."}
          </p>
        )}
      </div>
    </div>
  );
}
