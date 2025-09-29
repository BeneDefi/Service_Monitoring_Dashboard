"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type PingResult = {
  ok: boolean;
  status: number;
  statusText: string;
  latency: number; // ms
  date: string; // ISO
  url: string;
};

const PRESET_INTERVALS = [10, 30, 60, 120, 300]; // seconds

function formatTime(dateIso?: string) {
  if (!dateIso) return "-";
  try {
    const d = new Date(dateIso);
    return d.toLocaleTimeString();
  } catch {
    return "-";
  }
}

function statusColor(result?: PingResult) {
  if (!result) return "secondary" as const;
  if (!result.ok) return "destructive" as const;
  if (result.status >= 500) return "destructive" as const;
  if (result.status >= 400) return "destructive" as const;
  if (result.status >= 300) return "secondary" as const;
  return "default" as const;
}

export default function ServiceMonitor({
  defaultUrl = "https://starmint.onrender.com/",
  defaultRunning = true,
  defaultIntervalSec = 30,
}: {
  defaultUrl?: string;
  defaultRunning?: boolean;
  defaultIntervalSec?: number; // seconds
}) {
  const [url, setUrl] = useState(defaultUrl);
  const [running, setRunning] = useState(defaultRunning);
  const [intervalSec, setIntervalSec] = useState<number>(defaultIntervalSec);
  const [last, setLast] = useState<PingResult | null>(null);
  const [log, setLog] = useState<PingResult[]>([]);
  const timerRef = useRef<number | null>(null);
  const [isPinging, setIsPinging] = useState(false);

  const health = useMemo(() => {
    const recent = log.slice(-5);
    if (recent.length === 0) return { label: "Unknown", color: "secondary" as const };
    const okCount = recent.filter((r) => r.ok).length;
    const ratio = okCount / recent.length;
    if (ratio >= 0.8) return { label: "Healthy", color: "default" as const };
    if (ratio >= 0.4) return { label: "Degraded", color: "secondary" as const };
    return { label: "Down", color: "destructive" as const };
  }, [log]);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const ping = useCallback(async () => {
    setIsPinging(true);
    try {
      const res = await fetch(`/api/ping?url=${encodeURIComponent(url)}`, {
        cache: "no-store",
      });
      const json = (await res.json()) as PingResult;
      setLast(json);
      setLog((prev) => [...prev.slice(-49), json]);
    } catch (e) {
      const now = new Date().toISOString();
      const fallback: PingResult = {
        ok: false,
        status: 0,
        statusText: (e as Error)?.message || "Network error",
        latency: 0,
        date: now,
        url,
      };
      setLast(fallback);
      setLog((prev) => [...prev.slice(-49), fallback]);
    } finally {
      setIsPinging(false);
    }
  }, [url]);

  const scheduleNext = useCallback(() => {
    clearTimer();
    if (!running) return;
    const delay = Math.max(1, intervalSec) * 1000;
    timerRef.current = window.setTimeout(async () => {
      await ping();
      scheduleNext();
    }, delay);
  }, [running, intervalSec, ping, clearTimer]);

  useEffect(() => {
    clearTimer();
    if (running) {
      // immediate ping, then schedule the next based on completion
      (async () => {
        await ping();
        scheduleNext();
      })();
    }
    return () => clearTimer();
  }, [running, intervalSec, url, ping, scheduleNext, clearTimer]);

  // Cleanup on unmount
  useEffect(() => () => clearTimer(), [clearTimer]);

  return (
    <Card className="w-full max-w-4xl">
      <CardHeader>
        <CardTitle>Service Monitor</CardTitle>
        <CardDescription>
          Pings the service every {intervalSec}s and shows live status.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label className="text-sm font-medium">Service URL</label>
            <Input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com/"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Interval</label>
            <div className="flex items-center gap-2">
              <Select
                value={String(intervalSec)}
                onValueChange={(v) => setIntervalSec(Number(v))}
              >
                <SelectTrigger className="w-[160px]">
                  <SelectValue placeholder="Select interval" />
                </SelectTrigger>
                <SelectContent>
                  {PRESET_INTERVALS.map((s) => (
                    <SelectItem key={s} value={String(s)}>
                      {s} seconds
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                className="w-[120px]"
                type="number"
                min={1}
                step={1}
                value={intervalSec}
                onChange={(e) => setIntervalSec(Math.max(1, Number(e.target.value || 1)))}
              />
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-md border p-3">
            <div className="text-xs text-muted-foreground">Last Ping</div>
            <div className="text-lg font-semibold">{formatTime(last?.date)}</div>
          </div>
          <div className="rounded-md border p-3">
            <div className="text-xs text-muted-foreground">Status</div>
            <div className="flex items-center gap-2">
              <Badge variant={statusColor(last)}>
                {last ? `${last.status} ${last.statusText}` : "-"}
              </Badge>
              <span className="text-sm text-muted-foreground">
                {last ? `${last.latency} ms` : ""}
              </span>
            </div>
          </div>
          <div className="rounded-md border p-3">
            <div className="text-xs text-muted-foreground">Health</div>
            <div className="flex items-center gap-2">
              <Badge variant={health.color}>{health.label}</Badge>
              <span className="text-sm text-muted-foreground">
                {(() => {
                  const recent = log.slice(-5);
                  const okCount = recent.filter((r) => r.ok).length;
                  return recent.length ? `${okCount}/${recent.length} OK` : "no data";
                })()}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[140px]">Time</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Latency</TableHead>
                <TableHead>URL</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...log].reverse().slice(0, 20).map((r, idx) => (
                <TableRow key={`${r.date}-${idx}`}>
                  <TableCell>{formatTime(r.date)}</TableCell>
                  <TableCell>
                    <Badge variant={statusColor(r)}>
                      {r.status} {r.statusText}
                    </Badge>
                  </TableCell>
                  <TableCell>{r.latency} ms</TableCell>
                  <TableCell className="truncate max-w-[280px]" title={r.url}>
                    {r.url}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
      <CardFooter className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Switch
            checked={running}
            onCheckedChange={(v) => setRunning(v)}
            id="monitor-running"
          />
          <label htmlFor="monitor-running" className="text-sm">
            {running ? "Monitoring: On" : "Monitoring: Off"}
          </label>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setRunning((r) => !r)}>
            {running ? "Stop" : "Start"}
          </Button>
          <Button onClick={ping} disabled={isPinging}>
            {isPinging ? "Pinging..." : "Ping Now"}
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}