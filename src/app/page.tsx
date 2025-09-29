"use client";

import ServiceMonitor from "@/components/monitor/ServiceMonitor";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

export default function Home() {
  return (
    <main className="min-h-screen w-full px-4 py-10 md:px-8 bg-[var(--color-background)] text-[var(--color-foreground)]">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <div className="space-y-2">
            <h1 className="text-3xl font-semibold tracking-tight">Service Monitoring Dashboard</h1>
            <p className="text-sm text-muted-foreground">
              This page pings the target service every 30 seconds by default to keep it awake and report health.
            </p>
          </div>
          <ThemeToggle />
        </header>
        <ServiceMonitor defaultUrl="https://starmint.onrender.com/" defaultRunning={true} defaultIntervalSec={30} />
      </div>
    </main>
  );
}