import { controlClass } from "./Field";

interface MonthPickerProps {
  id: string;
  value: string;
  onChange: (month: string) => void;
}

export function MonthPicker({ id, value, onChange }: MonthPickerProps) {
  return (
    <label htmlFor={id} className="flex items-center gap-2 text-[13px] text-muted">
      Month
      <input
        id={id}
        type="month"
        value={value}
        onChange={(event) => {
          if (event.target.value) onChange(event.target.value);
        }}
        className={`${controlClass} w-44`}
      />
    </label>
  );
}
