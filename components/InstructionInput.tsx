import { useState } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface InstructionInputProps {
  value: string;
  onChange: (val: string) => void;
  onSubmit: (instruction: string) => void;
  isProcessing: boolean;
}

export function InstructionInput({ value, onChange, onSubmit, isProcessing }: InstructionInputProps) {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (value.trim()) onSubmit(value.trim());
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <Input
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder="Enter booking instruction... e.g. 'Book 9 AM tomorrow for 10 pallets'"
        className="flex-1"
        maxLength={500}
      />
      <Button type="submit" disabled={isProcessing || !value.trim()}>
        <Send className="h-4 w-4 mr-1" />
        {isProcessing ? "Processing..." : "Send"}
      </Button>
    </form>
  );
}
