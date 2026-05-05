import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BarChart3, Download } from "lucide-react";
import { format, parseISO } from "date-fns";

interface Booking {
  id: string;
  slot_date: string;
  slot_time: string;
  requester_name: string;
  requester_email: string;
  num_pallets: number;
  status: string;
  created_at: string;
}

interface SlotWithCount {
  slot_date: string;
  slot_time: string;
  bookingCount: number;
}

interface ReportingPanelProps {
  slots: SlotWithCount[];
  bookings: Booking[];
}

export function ReportingPanel({ slots, bookings }: ReportingPanelProps) {
  const stats = useMemo(() => {
    const confirmed = bookings.filter(b => b.status === "confirmed");
    const totalPallets = confirmed.reduce((s, b) => s + b.num_pallets, 0);
    const totalSlots = slots.length;
    const usedSlotKeys = new Set(confirmed.map(b => `${b.slot_date}-${b.slot_time}`));
    const utilization = totalSlots > 0 ? Math.round((usedSlotKeys.size / totalSlots) * 100) : 0;

    // Top requesters
    const requesterMap: Record<string, { name: string; trucks: number; pallets: number }> = {};
    confirmed.forEach(b => {
      const key = b.requester_email;
      if (!requesterMap[key]) requesterMap[key] = { name: b.requester_name, trucks: 0, pallets: 0 };
      requesterMap[key].trucks += 1;
      requesterMap[key].pallets += b.num_pallets;
    });
    const topRequesters = Object.values(requesterMap)
      .sort((a, b) => b.pallets - a.pallets)
      .slice(0, 5);

    // Bookings per day
    const perDay: Record<string, { trucks: number; pallets: number }> = {};
    confirmed.forEach(b => {
      if (!perDay[b.slot_date]) perDay[b.slot_date] = { trucks: 0, pallets: 0 };
      perDay[b.slot_date].trucks += 1;
      perDay[b.slot_date].pallets += b.num_pallets;
    });
    const days = Object.keys(perDay).sort();
    const maxTrucks = Math.max(1, ...days.map(d => perDay[d].trucks));

    return {
      totalBookings: confirmed.length,
      totalPallets,
      utilization,
      topRequesters,
      perDay,
      days,
      maxTrucks,
    };
  }, [bookings, slots]);

  const exportCsv = () => {
    const header = ["Date", "Time", "Requester", "Email", "Pallets", "Status", "Created At"];
    const rows = bookings.map(b => [
      b.slot_date,
      b.slot_time,
      b.requester_name,
      b.requester_email,
      String(b.num_pallets),
      b.status,
      b.created_at,
    ]);
    const csv = [header, ...rows]
      .map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `dock-bookings-${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2 font-display text-lg">
          <BarChart3 className="h-5 w-5 text-primary" />
          Reporting
        </CardTitle>
        <Button size="sm" variant="outline" onClick={exportCsv} disabled={bookings.length === 0}>
          <Download className="h-4 w-4" />
          Export CSV
        </Button>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* KPI cards */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <KpiCard label="Total Bookings" value={stats.totalBookings} />
          <KpiCard label="Total Pallets" value={stats.totalPallets} />
          <KpiCard label="Slot Utilization" value={`${stats.utilization}%`} />
          <KpiCard label="Available Slots" value={slots.length} />
        </div>

        {/* Bookings per day */}
        <div>
          <h3 className="mb-2 font-display text-sm font-semibold">Trucks per day</h3>
          {stats.days.length === 0 ? (
            <p className="text-sm text-muted-foreground">No bookings to report.</p>
          ) : (
            <div className="space-y-2">
              {stats.days.map(d => {
                const v = stats.perDay[d];
                const pct = Math.round((v.trucks / stats.maxTrucks) * 100);
                return (
                  <div key={d} className="flex items-center gap-3">
                    <div className="w-28 text-xs text-muted-foreground">
                      {format(parseISO(d), "MMM d")}
                    </div>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                      <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="w-24 text-right text-xs">
                      {v.trucks} trucks · {v.pallets} pallets
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top requesters */}
        <div>
          <h3 className="mb-2 font-display text-sm font-semibold">Top requesters</h3>
          {stats.topRequesters.length === 0 ? (
            <p className="text-sm text-muted-foreground">No requesters yet.</p>
          ) : (
            <ul className="divide-y rounded-md border">
              {stats.topRequesters.map(r => (
                <li key={r.name} className="flex items-center justify-between px-3 py-2 text-sm">
                  <span className="font-medium">{r.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {r.trucks} trucks · {r.pallets} pallets
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function KpiCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border bg-card p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 font-display text-2xl font-bold">{value}</div>
    </div>
  );
}
