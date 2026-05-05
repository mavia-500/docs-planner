import { useState, useMemo } from "react";
import { format, parseISO } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { MAX_TRUCKS_PER_HOUR } from "@/lib/scheduling";

interface Booking {
  id: string;
  slot_date: string;
  slot_time: string;
  requester_name: string;
  num_pallets: number;
}

interface Slot {
  slot_date: string;
  slot_time: string;
  bookingCount: number;
}

interface EditBookingDialogProps {
  booking: Booking | null;
  slots: Slot[];
  onClose: () => void;
  onUpdated: () => void;
}

export function EditBookingDialog({ booking, slots, onClose, onUpdated }: EditBookingDialogProps) {
  const [date, setDate] = useState<string>("");
  const [time, setTime] = useState<string>("");
  const [saving, setSaving] = useState(false);

  // Initialize from booking when it opens
  const open = booking !== null;
  if (booking && date === "" && time === "") {
    setDate(booking.slot_date);
    setTime(booking.slot_time);
  }

  const dates = useMemo(() => Array.from(new Set(slots.map(s => s.slot_date))).sort(), [slots]);

  const timesForDate = useMemo(() => {
    return slots
      .filter(s => s.slot_date === date)
      .sort((a, b) => a.slot_time.localeCompare(b.slot_time));
  }, [slots, date]);

  const handleClose = () => {
    setDate("");
    setTime("");
    onClose();
  };

  const handleSave = async () => {
    if (!booking) return;
    if (!date || !time) {
      toast({ title: "Missing", description: "Pick a date and time", variant: "destructive" });
      return;
    }
    if (date === booking.slot_date && time === booking.slot_time) {
      handleClose();
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from("bookings")
        .update({ slot_date: date, slot_time: time })
        .eq("id", booking.id);

      if (error) {
        if (error.message.toLowerCase().includes("trucks per hour")) {
          toast({ title: "Slot full", description: `Maximum ${MAX_TRUCKS_PER_HOUR} trucks per hour. Please choose another slot.`, variant: "destructive" });
        } else {
          throw error;
        }
        return;
      }

      toast({ title: "Booking rescheduled ✅", description: `${booking.requester_name} moved to ${format(parseISO(date), "MMM d")} at ${time.slice(0, 5)}` });
      onUpdated();
      handleClose();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Update failed";
      toast({ title: "Update failed", description: message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) handleClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reschedule booking</DialogTitle>
        </DialogHeader>

        {booking && (
          <div className="space-y-4">
            <div className="rounded-lg bg-muted/40 p-3 text-sm">
              <div className="font-medium">{booking.requester_name}</div>
              <div className="text-xs text-muted-foreground">
                Currently: {format(parseISO(booking.slot_date), "MMM d")} at {booking.slot_time.slice(0, 5)} · {booking.num_pallets} pallets
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>New date</Label>
                <Select value={date} onValueChange={(v) => { setDate(v); setTime(""); }}>
                  <SelectTrigger><SelectValue placeholder="Pick date" /></SelectTrigger>
                  <SelectContent>
                    {dates.map(d => (
                      <SelectItem key={d} value={d}>{format(parseISO(d), "EEE, MMM d")}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>New time</Label>
                <Select value={time} onValueChange={setTime} disabled={!date}>
                  <SelectTrigger><SelectValue placeholder="Pick time" /></SelectTrigger>
                  <SelectContent className="max-h-72">
                    {timesForDate.map(s => {
                      const isSelf = booking.slot_date === s.slot_date && booking.slot_time === s.slot_time;
                      const full = !isSelf && s.bookingCount >= MAX_TRUCKS_PER_HOUR;
                      return (
                        <SelectItem key={s.slot_time} value={s.slot_time} disabled={full}>
                          {s.slot_time.slice(0, 5)} {full ? "· full" : `· ${s.bookingCount}/${MAX_TRUCKS_PER_HOUR}`}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving}>{saving ? "Saving..." : "Save changes"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
