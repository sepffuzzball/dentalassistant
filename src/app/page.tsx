import Link from "next/link";
import { ChevronRightIcon, DollarSignIcon, ShieldCheckIcon, ChartBarIcon } from "lucide-react";

export default function Page() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="border-b border-border">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="text-xl font-bold text-primary">Dental Assistant</div>
          <nav className="flex gap-4">
            <Link href="/pricing" className="text-sm hover:text-primary">Pricing</Link>
            <Link href="/login" className="text-sm hover:text-primary">Login</Link>
            <Link href="/signup" className="text-sm bg-primary text-primary-foreground rounded-md px-4 py-2 hover:opacity-90">
              Sign Up
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 pt-24 pb-16">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h1 className="text-4xl font-bold leading-tight">
              Dental Financial Analytics
              <br />
              <span className="text-primary">Made Simple</span>
            </h1>
            <p className="mt-6 text-lg text-muted-foreground">
              Manage multi-practice finances, analyze profitability, track key metrics, and make data-driven decisions with synthetic clinical data.
            </p>
            <div className="mt-8 flex gap-4">
              <Link href="/signup" className="bg-primary text-primary-foreground rounded-md px-6 py-3 text-lg hover:opacity-90">
                Get Started
              </Link>
              <Link href="/login" className="border border-border rounded-md px-6 py-3 text-lg hover:bg-muted">
                Demo Login
              </Link>
            </div>
          </div>
          <div className="bg-card rounded-xl p-8 shadow-sm">
            <h2 className="text-xl font-semibold">Key Features</h2>
            <ul className="mt-4 space-y-4">
              <li className="flex items-start gap-3">
                <DollarSignIcon className="h-5 w-5 text-primary mt-1" />
                <div>
                  <strong>Profitability Engine</strong>
                  <p className="text-sm text-muted-foreground">Real-time revenue, cost, margin calculations per appointment and procedure.</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <ShieldCheckIcon className="h-5 w-5 text-primary mt-1" />
                <div>
                  <strong>Tenant-Scoped Data</strong>
                  <p className="text-sm text-muted-foreground">Strictly isolated multi-practice architecture. Your data stays yours.</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <ChartBarIcon className="h-5 w-5 text-primary mt-1" />
                <div>
                  <strong>Dashboard Analytics</strong>
                  <p className="text-sm text-muted-foreground">KPI trends, procedure breakdowns, payer analysis, and recommendations.</p>
                </div>
              </li>
            </ul>
            <div className="mt-6 text-center">
              <Link href="/signup" className="inline-flex items-center text-primary gap-1 hover:underline">
                See all features <ChevronRightIcon className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonial / Value */}
      <section className="border-t border-border py-12">
        <div className="max-w-6xl mx-auto px-6">
          <blockquote className="text-lg italic text-muted-foreground text-center">
            &ldquo;Dental Assistant transformed our practice financial management. We now have clear visibility into profitability across providers and procedures.&rdquo;
          </blockquote>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-primary/5 py-16">
        <div className="max-w-6xl mx-auto px-6 text-center">
          <h2 className="text-3xl font-bold">Ready to get started?</h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Create your practice account and start analyzing your financial data.
          </p>
          <Link href="/signup" className="mt-8 inline-block bg-primary text-primary-foreground rounded-md px-8 py-4 text-xl hover:opacity-90">
            Create Account
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="max-w-6xl mx-auto px-6 text-center text-sm text-muted-foreground">
          <p>Dental Assistant MVP. No clinical data. Synthetic demo only.</p>
        </div>
      </footer>
    </div>
  );
}
