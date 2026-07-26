"use client";
import Link from "next/link";
import { LayoutDashboardIcon, CalendarIcon, SyringeIcon, ShieldCheckIcon, DollarSignIcon, SettingsIcon } from "lucide-react";
import { usePathname } from "next/navigation";

export function Sidebar() {
  const path = usePathname();

  const items = [
    { icon: LayoutDashboardIcon, label: "Dashboard", href: "/app/dashboard" },
    { icon: CalendarIcon, label: "Appointments", href: "/app/appointments" },
    { icon: SyringeIcon, label: "Procedures", href: "/app/procedures" },
    { icon: ShieldCheckIcon, label: "Insurance", href: "/app/insurance" },
    { icon: DollarSignIcon, label: "Costs", href: "/app/costs" },
    { icon: SettingsIcon, label: "Settings", href: "/app/settings" },
  ];

  return (
    <aside className="w-60 border-r border-border bg-card">
      <div className="p-4 text-xl font-bold text-primary">DA</div>
      <nav className="mt-2">
        {items.map((item) => {
          const Icon = item.icon;
          const active = path === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-2 text-sm ${
                active ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
