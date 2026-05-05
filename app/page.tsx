"use client";
import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ExcelUploader } from "@/components/ExcelUploader";
import { TimeSlotGrid } from "@/components/TimeSlotGrid";
import { BookingForm } from "@/components/BookingForm";
import { SuggestedPrompts } from "@/components/SuggestedPrompts";
import { BookingsList } from "@/components/BookingsList";
import { InstructionInput } from "@/components/InstructionInput";
import { ScheduleReview } from "@/components/ScheduleReview";
import { ReportingPanel } from "@/components/ReportingPanel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Truck } from "lucide-react";

interface SlotWithCount {
  slot_date: string;
  slot_time: string;
  bookingCount: number;
}

export default function Index() {
  const [slots, setSlots] = useState<SlotWithCount[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<{
    date: string;
    time: string;
  } | null>(null);
  const [instruction, setInstruction] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const fetchData = useCallback(async () => {
    // Fetch available slots
    const { data: slotData } = await supabase
      .from("available_slots")
      .select("slot_date, slot_time")
      .eq("is_available", true)
      .order("slot_date")
      .order("slot_time");

    // Fetch bookings
    const { data: bookingData } = await supabase
      .from("bookings")
      .select("*")
      .eq("status", "confirmed")
      .order("created_at", { ascending: false });

    const bookingsList = bookingData || [];

    // Count bookings per slot's hour
    const slotsWithCounts: SlotWithCount[] = (slotData || []).map((s: any) => {
      const slotHour = s.slot_time.slice(0, 2);
      const count = bookingsList.filter(
        (b: any) =>
          b.slot_date === s.slot_date &&
          b.slot_time.slice(0, 2) === slotHour &&
          b.status === "confirmed",
      ).length;
      return { ...s, bookingCount: count };
    });

    setSlots(slotsWithCounts);
    setBookings(bookingsList);
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSelectPrompt = (prompt: string) => {
    setInstruction(prompt);
  };

  const handleInstruction = async (text: string) => {
    setIsProcessing(true);
    // For now, just show the instruction was received
    // AI processing will be added later
    setTimeout(() => {
      setIsProcessing(false);
      setInstruction("");
    }, 500);
  };

  return (
    <div className="min-h-screen bg-white/50">
      {/* Header */}
      <header className="border-b bg-card ">
        <div className="container mx-auto flex items-center gap-3 px-4 py-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Truck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold tracking-tight">
              DockScheduler
            </h1>
            <p className="text-xs text-muted-foreground">
              Hours 7:00–15:00 · Max 12 trucks/hour · 15-min slots
            </p>
          </div>
          <div className="ml-auto flex items-center gap-4 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-accent" /> Available
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-secondary" /> Partial
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-destructive" /> Full
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-6">
        {/* Instruction bar + suggested prompts */}
        <div className="space-y-3">
          <InstructionInput
            value={instruction}
            onChange={setInstruction}
            onSubmit={handleInstruction}
            isProcessing={isProcessing}
          />
          <SuggestedPrompts onSelectPrompt={handleSelectPrompt} />
        </div>

        <Tabs defaultValue="book" className="space-y-6">
          <TabsList>
            <TabsTrigger value="book">Book Slots</TabsTrigger>
            <TabsTrigger value="review">Review Schedule</TabsTrigger>
            <TabsTrigger value="report">Reporting</TabsTrigger>
          </TabsList>

          <TabsContent value="book" className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="space-y-6">
                <ExcelUploader onSlotsUploaded={fetchData} />
                {selectedSlot && (
                  <BookingForm
                    selectedDate={selectedSlot.date}
                    selectedTime={selectedSlot.time}
                    onClose={() => setSelectedSlot(null)}
                    onBooked={fetchData}
                  />
                )}
              </div>

              <div className="lg:col-span-2">
                <TimeSlotGrid
                  slots={slots}
                  selectedDate={null}
                  onSelectSlot={(date, time) => setSelectedSlot({ date, time })}
                />
              </div>
            </div>

            <BookingsList
              bookings={bookings}
              slots={slots}
              onUpdated={fetchData}
            />
          </TabsContent>

          <TabsContent value="review">
            <ScheduleReview slots={slots} bookings={bookings} />
          </TabsContent>

          <TabsContent value="report">
            <ReportingPanel slots={slots} bookings={bookings} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
