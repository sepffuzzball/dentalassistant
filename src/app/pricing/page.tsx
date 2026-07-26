import Link from "next/link";

export default function Page() {
  const hasBilling = !!process.env.STRIPE_SECRET_KEY;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="text-xl font-bold text-primary">Dental Assistant</Link>
          <nav className="flex gap-4">
            <Link href="/login" className="text-sm hover:text-primary">Login</Link>
            <Link href="/signup" className="text-sm bg-primary text-primary-foreground rounded-md px-4 py-2 hover:opacity-90">
              Sign Up
            </Link>
          </nav>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-6 pt-24 pb-16">
        <div className="bg-card rounded-xl p-8 shadow-sm max-w-md mx-auto">
          <h1 className="text-3xl font-bold text-center">Pricing</h1>
          <div className="mt-6 text-center">
            <div className="text-5xl font-bold text-primary">$0</div>
            <p className="mt-2 text-muted-foreground">Free during MVP</p>
          </div>
          <ul className="mt-6 space-y-3 text-sm">
            <li>- Full financial analytics dashboard</li>
            <li>- Multi-practice tenant isolation</li>
            <li>- Procedure and payer profitability</li>
            <li>- Synthetic demo data included</li>
            <li>- Stripe billing scaffold (disabled)</li>
          </ul>
          <div className="mt-8">
            {hasBilling ? (
              <Link href="/app/settings" className="block bg-primary text-primary-foreground rounded-md px-6 py-3 text-center hover:opacity-90">
                Manage Billing
              </Link>
            ) : (
              <p className="text-center text-muted-foreground italic">
                Configuration required. Set STRIPE_SECRET_KEY and STRIPE_PRICE_ID in .env to enable billing.
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
