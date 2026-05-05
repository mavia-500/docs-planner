import { useState } from "react";
import { format, parseISO } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ClipboardList, Pencil, Trash2 } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { EditBookingDialog } from "./EditBookingDialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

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

interface Slot {
  slot_date: string;
  slot_time: string;
  bookingCount: number;
}

interface BookingsListProps {
  bookings: Booking[];
  slots: Slot[];
  onUpdated: () => void;
}

export function BookingsList({ bookings, slots, onUpdated }: BookingsListProps) {
  const [editing, setEditing] = useState<Booking | null>(null);
  const [deleting, setDeleting] = useState<Booking | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!deleting) return;
    setIsDeleting(true);
    try {
      const { error } = await supabase.from("bookings").delete().eq("id", deleting.id);
      if (error) throw error;
      toast({ title: "Booking deleted", description: `${deleting.requester_name} removed from ${format(parseISO(deleting.slot_date), "MMM d")} at ${deleting.slot_time.slice(0, 5)}` });
      setDeleting(null);
      onUpdated();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Delete failed";
      toast({ title: "Delete failed", description: message, variant: "destructive" });
    } finally {
      setIsDeleting(false);
    }
  };

  if (bookings.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-lg">
          <ClipboardList className="h-5 w-5 text-primary" />
          Recent Bookings
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Time</TableHead>
                <TableHead>Requester</TableHead>
                <TableHead>Pallets</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bookings.map(b => (
                <TableRow key={b.id}>
                  <TableCell className="font-medium">{format(parseISO(b.slot_date), "MMM d")}</TableCell>
                  <TableCell>{b.slot_time.slice(0, 5)}</TableCell>
                  <TableCell>
                    <div>{b.requester_name}</div>
                    <div className="text-xs text-muted-foreground">{b.requester_email}</div>
                  </TableCell>
                  <TableCell>{b.num_pallets}</TableCell>
                  <TableCell>
                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                      b.status === "confirmed"
                        ? "bg-accent/10 text-accent"
                        : "bg-destructive/10 text-destructive"
                    }`}>
                      {b.status}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="ghost" onClick={() => setEditing(b)}>
                      <Pencil className="h-3.5 w-3.5 mr-1" />
                      Reschedule
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setDeleting(b)} className="text-destructive hover:text-destructive">
                      <Trash2 className="h-3.5 w-3.5 mr-1" />
                      Delete
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>

      <EditBookingDialog
        booking={editing}
        slots={slots}
        onClose={() => setEditing(null)}
        onUpdated={onUpdated}
      />

      <AlertDialog open={deleting !== null} onOpenChange={(v) => { if (!v) setDeleting(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this booking?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting && (
                <>
                  This will permanently remove the booking for{" "}
                  <span className="font-medium">{deleting.requester_name}</span> on{" "}
                  {format(parseISO(deleting.slot_date), "MMM d")} at {deleting.slot_time.slice(0, 5)}.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={isDeleting} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {isDeleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
