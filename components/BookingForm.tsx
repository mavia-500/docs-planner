import { useState } from "react";
import { format, parseISO } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Truck, X } from "lucide-react";

interface BookingFormProps {
  selectedDate: string;
  selectedTime: string;
  onClose: () => void;
  onBooked: () => void;
}

export function BookingForm({ selectedDate, selectedTime, onClose, onBooked }: BookingFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pallets, setPallets] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim() || !email.trim() || !pallets) {
      toast({ title: "Missing fields", description: "Please fill all fields", variant: "destructive" });
      return;
    }

    const palletCount = parseInt(pallets);
    if (isNaN(palletCount) || palletCount < 1) {
      toast({ title: "Invalid pallets", description: "Please enter a valid pallet count", variant: "destructive" });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      toast({ title: "Invalid email", description: "Please enter a valid email address", variant: "destructive" });
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await supabase.from("bookings").insert({
        slot_date: selectedDate,
        slot_time: selectedTime,
        requester_name: name.trim(),
        requester_email: email.trim(),
        num_pallets: palletCount,
      });

      if (error) {
        if (error.message.includes("Maximum 12 trucks") || error.message.toLowerCase().includes("trucks per hour")) {
          toast({ title: "Slot full", description: "Maximum 12 trucks per hour. Please choose another slot.", variant: "destructive" });
        } else {
          throw error;
        }
        return;
      }

      toast({ title: "Booking confirmed! ✅", description: `${name} booked for ${format(parseISO(selectedDate), "MMM d")} at ${selectedTime.slice(0, 5)}` });
      onBooked();
      onClose();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Booking failed";
      toast({ title: "Booking failed", description: message, variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="border-primary/20 shadow-lg">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="flex items-center gap-2 font-display text-lg">
          <Truck className="h-5 w-5 text-primary" />
          Book Slot
        </CardTitle>
        <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
          <X className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent>
        <div className="mb-4 rounded-lg bg-primary/5 p-3 text-sm">
          <span className="font-semibold">{format(parseISO(selectedDate), "EEEE, MMM d")}</span>
          {" at "}
          <span className="font-semibold">{selectedTime.slice(0, 5)}</span>
          <span className="text-muted-foreground"> (15 min slot)</span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="name">Requester Name</Label>
            <Input id="name" value={name} onChange={e => setName(e.target.value)} placeholder="Company / Driver name" maxLength={100} />
          </div>
          <div>
            <Label htmlFor="email">Email Address</Label>
            <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="driver@company.com" maxLength={255} />
          </div>
          <div>
            <Label htmlFor="pallets">Number of Pallets</Label>
            <Input id="pallets" type="number" min={1} max={100} value={pallets} onChange={e => setPallets(e.target.value)} placeholder="e.g. 12" />
          </div>
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Booking..." : "Confirm Booking"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
