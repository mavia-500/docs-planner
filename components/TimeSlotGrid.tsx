import { format, parseISO } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Clock } from "lucide-react";
import { MAX_TRUCKS_PER_HOUR } from "@/lib/scheduling";

interface Slot {
  slot_date: string;
  slot_time: string;
  bookingCount: number;
}

interface TimeSlotGridProps {
  slots: Slot[];
  selectedDate: string | null;
  onSelectSlot: (date: string, time: string) => void;
}

export function TimeSlotGrid({ slots, selectedDate, onSelectSlot }: TimeSlotGridProps) {
  const filteredSlots = selectedDate
    ? slots.filter(s => s.slot_date === selectedDate)
    : slots;

  // Group by date
  const grouped = filteredSlots.reduce<Record<string, Slot[]>>((acc, slot) => {
    if (!acc[slot.slot_date]) acc[slot.slot_date] = [];
    acc[slot.slot_date].push(slot);
    return acc;
  }, {});

  const dates = Object.keys(grouped).sort();

  if (dates.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-muted-foreground">
          No available time slots. Upload an Excel schedule to get started.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {dates.map(date => (
        <Card key={date}>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-display">
              {format(parseISO(date), "EEEE, MMMM d, yyyy")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
              {grouped[date].sort((a, b) => a.slot_time.localeCompare(b.slot_time)).map(slot => {
                const isFull = slot.bookingCount >= MAX_TRUCKS_PER_HOUR;
                const hasBookings = slot.bookingCount > 0;

                return (
                  <button
                    key={`${slot.slot_date}-${slot.slot_time}`}
                    onClick={() => !isFull && onSelectSlot(slot.slot_date, slot.slot_time)}
                    disabled={isFull}
                    className={`flex flex-col items-center rounded-lg p-2 text-xs font-medium transition-all ${
                      isFull
                        ? "bg-destructive/10 text-destructive cursor-not-allowed"
                        : hasBookings
                        ? "bg-secondary/15 text-secondary-foreground hover:bg-secondary/25 border border-secondary/30"
                        : "bg-accent/10 text-accent hover:bg-accent/20 border border-accent/30"
                    }`}
                  >
                    <Clock className="h-3 w-3 mb-0.5" />
                    <span>{slot.slot_time.slice(0, 5)}</span>
                    <span className="text-[10px] opacity-70">{slot.bookingCount}/{MAX_TRUCKS_PER_HOUR}</span>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
