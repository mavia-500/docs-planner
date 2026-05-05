import { useState, useRef } from "react";
import { Upload, FileSpreadsheet, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { parseExcelFile, type ParsedSlot } from "@/lib/excel-parser";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

interface ExcelUploaderProps {
  onSlotsUploaded: () => void;
}

export function ExcelUploader({ onSlotsUploaded }: ExcelUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedCount, setUploadedCount] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    if (!file.name.match(/\.(xlsx|xls|csv)$/i)) {
      toast({ title: "Invalid file", description: "Please upload an Excel (.xlsx, .xls) or CSV file", variant: "destructive" });
      return;
    }

    setIsUploading(true);
    setUploadedCount(null);

    try {
      const slots: ParsedSlot[] = await parseExcelFile(file);
      if (slots.length === 0) {
        toast({ title: "No slots found", description: "Could not find any time slots. Use columns: Date, Start, End (or Date, Time)", variant: "destructive" });
        setIsUploading(false);
        return;
      }

      // Clear existing slots and insert new ones
      await supabase.from("available_slots").delete().neq("id", "00000000-0000-0000-0000-000000000000");

      const insertData = slots.map(s => ({ slot_date: s.date, slot_time: s.time, is_available: true }));

      // Insert in batches of 100
      for (let i = 0; i < insertData.length; i += 100) {
        const batch = insertData.slice(i, i + 100);
        const { error } = await supabase.from("available_slots").insert(batch);
        if (error) throw error;
      }

      setUploadedCount(slots.length);
      toast({ title: "Slots uploaded!", description: `${slots.length} time slots imported successfully` });
      onSlotsUploaded();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Upload failed";
      toast({ title: "Upload failed", description: message, variant: "destructive" });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-lg">
          <FileSpreadsheet className="h-5 w-5 text-primary" />
          Upload Schedule
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer ${
            isDragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
          }`}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const file = e.dataTransfer.files[0];
            if (file) handleFile(file);
          }}
          onClick={() => fileRef.current?.click()}
        >
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
          />
          {isUploading ? (
            <div className="animate-pulse text-muted-foreground">Processing file...</div>
          ) : uploadedCount !== null ? (
            <div className="flex flex-col items-center gap-2">
              <CheckCircle className="h-8 w-8 text-accent" />
              <p className="text-sm font-medium">{uploadedCount} slots imported</p>
              <Button variant="outline" size="sm">Upload new file</Button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <Upload className="h-8 w-8 text-muted-foreground" />
              <p className="text-sm font-medium">Drop Excel file or click to browse</p>
              <p className="text-xs text-muted-foreground">Columns: Date, Start, End (or Date, Time)</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
