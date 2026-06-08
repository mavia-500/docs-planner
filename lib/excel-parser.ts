import * as XLSX from 'xlsx';
import { isWithinOperatingHours, OPERATING_START_HOUR, OPERATING_END_HOUR, SLOT_MINUTES } from './scheduling';

export interface ParsedSlot {
  date: string; // YYYY-MM-DD
  time: string; // HH:MM:SS
}

export function parseExcelFile(file: File): Promise<ParsedSlot[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);

        const slots: ParsedSlot[] = [];

        for (const row of json) {
          const dateVal = row['Date'] || row['date'] || row['DATE'];
          const timeVal = row['Time'] || row['time'] || row['TIME'];
          const startVal = row['Start'] || row['start'] || row['START'];
          const endVal = row['End'] || row['end'] || row['END'];

          if (!dateVal) continue;

          const dateStr = parseDate(dateVal);
          if (!dateStr) continue;

          const opStart = OPERATING_START_HOUR * 60;
          const opEnd = OPERATING_END_HOUR * 60;

          if (startVal && endVal) {
            // Generate 15-min slots between start and end, clamped to operating hours
            let startMin = parseTimeToMinutes(startVal);
            let endMin = parseTimeToMinutes(endVal);
            if (startMin !== null && endMin !== null) {
              startMin = Math.max(startMin, opStart);
              endMin = Math.min(endMin, opEnd);
              for (let m = startMin; m < endMin; m += SLOT_MINUTES) {
                slots.push({ date: dateStr, time: minutesToTimeStr(m) });
              }
            }
          } else if (timeVal) {
            const timeStr = parseTimeStr(timeVal);
            if (timeStr && isWithinOperatingHours(timeStr)) {
              slots.push({ date: dateStr, time: timeStr });
            }
          } else {
            // No time info — auto-generate full operating-hour slots for that date
            for (let m = opStart; m < opEnd; m += SLOT_MINUTES) {
              slots.push({ date: dateStr, time: minutesToTimeStr(m) });
            }
          }
        }

        resolve(slots);
      } catch (err) {
        reject(new Error('Failed to parse Excel file. Please check the format.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsArrayBuffer(file);
  });
}

function parseDate(val: unknown): string | null {
  if (typeof val === 'number') {
    // Excel serial date
    const date = XLSX.SSF.parse_date_code(val);
    if (date) {
      return `${date.y}-${String(date.m).padStart(2, '0')}-${String(date.d).padStart(2, '0')}`;
    }
  }
  if (typeof val === 'string') {
    const d = new Date(val);
    if (!isNaN(d.getTime())) {
      return d.toISOString().split('T')[0];
    }
  }
  return null;
}

function parseTimeToMinutes(val: unknown): number | null {
  if (typeof val === 'number') {
    // Excel time fraction
    const totalMinutes = Math.round(val * 24 * 60);
    return totalMinutes;
  }
  if (typeof val === 'string') {
    const match = val.match(/^(\d{1,2}):(\d{2})/);
    if (match) return parseInt(match[1]) * 60 + parseInt(match[2]);
  }
  return null;
}

function parseTimeStr(val: unknown): string | null {
  if (typeof val === 'number') {
    return minutesToTimeStr(Math.round(val * 24 * 60));
  }
  if (typeof val === 'string') {
    const match = val.match(/^(\d{1,2}):(\d{2})/);
    if (match) return `${match[1].padStart(2, '0')}:${match[2]}:00`;
  }
  return null;
}

function minutesToTimeStr(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`;
}
