import { useMemo } from "react";
import { format, parseISO } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CalendarCheck } from "lucide-react";
import { MAX_TRUCKS_PER_HOUR } from "@/lib/scheduling";

interface Booking {
  id: string;
  slot_date: string;
  slot_time: string;
  requester_name: string;
  requester_email: string;
  num_pallets: number;
  status: string;
}

interface SlotWithCount {
  slot_date: string;
  slot_time: string;
  bookingCount: number;
}

interface ScheduleReviewProps {
  slots: SlotWithCount[];
  bookings: Booking[];
}

export function ScheduleReview({ slots, bookings }: ScheduleReviewProps) {
  const grouped = useMemo(() => {
    // Group bookings by date -> hour
    const map: Record<string, Record<string, Booking[]>> = {};
    bookings.filter(b => b.status === "confirmed").forEach(b => {
      const hour = b.slot_time.slice(0, 2) + ":00";
      if (!map[b.slot_date]) map[b.slot_date] = {};
      if (!map[b.slot_date][hour]) map[b.slot_date][hour] = [];
      map[b.slot_date][hour].push(b);
    });
    return map;
  }, [bookings]);

  const dates = Object.keys(grouped).sort();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-lg">
          <CalendarCheck className="h-5 w-5 text-primary" />
          Schedule Review
        </CardTitle>
      </CardHeader>
      <CardContent>
        {dates.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No bookings yet. Confirmed bookings will appear here grouped by day and hour.
          </p>
        ) : (
          <div className="space-y-6">
            {dates.map(date => {
              const totalSlotsForDate = slots.filter(s => s.slot_date === date).length;
              const totalBookings = Object.values(grouped[date]).reduce((acc, arr) => acc + arr.length, 0);
              const totalPallets = Object.values(grouped[date]).reduce(
                (acc, arr) => acc + arr.reduce((s, b) => s + b.num_pallets, 0),
                0,
              );
              return (
                <div key={date} className="space-y-2">
                  <div className="flex items-baseline justify-between">
                    <h3 className="font-display text-sm font-semibold">
                      {format(parseISO(date), "EEEE, MMMM d, yyyy")}
                    </h3>
                    <span className="text-xs text-muted-foreground">
                      {totalBookings} bookings · {totalPallets} pallets · {totalSlotsForDate} slots
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Hour</TableHead>
                          <TableHead>Trucks</TableHead>
                          <TableHead>Capacity</TableHead>
                          <TableHead>Pallets</TableHead>
                          <TableHead>Requesters</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {Object.keys(grouped[date]).sort().map(hour => {
                          const hourBookings = grouped[date][hour];
                          const trucks = hourBookings.length;
                          const pallets = hourBookings.reduce((s, b) => s + b.num_pallets, 0);
                          const pct = Math.round((trucks / MAX_TRUCKS_PER_HOUR) * 100);
                          const nearFull = trucks >= MAX_TRUCKS_PER_HOUR * 0.75;
                          return (
                            <TableRow key={hour}>
                              <TableCell className="font-medium">{hour}</TableCell>
                              <TableCell>{trucks}/{MAX_TRUCKS_PER_HOUR}</TableCell>
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
                                    <div
                                      className={`h-full ${
                                        trucks >= MAX_TRUCKS_PER_HOUR ? "bg-destructive" : nearFull ? "bg-secondary" : "bg-accent"
                                      }`}
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                  <span className="text-xs text-muted-foreground">{pct}%</span>
                                </div>
                              </TableCell>
                              <TableCell>{pallets}</TableCell>
                              <TableCell className="text-xs">
                                {hourBookings.map(b => b.requester_name).join(", ")}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
