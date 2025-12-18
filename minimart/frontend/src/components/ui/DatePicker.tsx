import { Calendar } from 'lucide-react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';

interface DatePickerProps {
  value: string; // ISO date string (YYYY-MM-DD) or empty
  onChange: (value: string) => void;
  min?: string; // ISO date string
  max?: string; // ISO date string
  placeholder?: string;
  className?: string;
  required?: boolean;
  label?: string;
}

export function DatePickerComponent({
  value,
  onChange,
  min,
  max,
  placeholder,
  className = '',
  required = false,
  label,
}: DatePickerProps) {
  const selectedDate = value ? new Date(value) : null;
  const minDate = min ? new Date(min) : undefined;
  const maxDate = max ? new Date(max) : undefined;

  const handleDateChange = (date: Date | null) => {
    if (date) {
      // Format as YYYY-MM-DD for date inputs
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      onChange(`${year}-${month}-${day}`);
    } else {
      onChange('');
    }
  };

  return (
    <div className={`relative z-10 ${className}`}>
      {label && (
        <label className="block text-sm font-medium text-slate-300 mb-2">
          {label} {required && <span className="text-red-400">*</span>}
        </label>
      )}
      <div className="relative z-50">
        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none z-10" />
        <DatePicker
          selected={selectedDate}
          onChange={handleDateChange}
          minDate={minDate}
          maxDate={maxDate}
          dateFormat="dd MMM yyyy"
          placeholderText={placeholder || 'Select date'}
          className={`w-full pl-10 pr-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all min-h-[44px] hover:border-slate-600 ${
            !value ? 'text-slate-500' : 'text-white'
          }`}
          wrapperClassName="w-full"
          required={required}
          popperClassName="date-picker-popper"
        />
      </div>
      <style>{`
        .react-datepicker-wrapper {
          width: 100%;
          position: relative;
        }
        .react-datepicker__input-container input {
          background-color: rgb(30 41 59) !important;
          border: 1px solid rgb(51 65 85) !important;
          border-radius: 0.75rem !important;
          color: rgb(255 255 255) !important;
          padding: 0.625rem 1rem 0.625rem 2.5rem !important;
          width: 100% !important;
          min-height: 44px !important;
        }
        .react-datepicker__input-container input:focus {
          outline: none;
          ring: 2px;
          ring-color: rgb(16 185 129 / 0.5);
        }
        .react-datepicker__input-container input::placeholder {
          color: rgb(148 163 184);
        }
        .react-datepicker {
          background-color: rgb(15 23 42);
          border: 1px solid rgb(51 65 85);
          border-radius: 0.75rem;
          font-family: inherit;
        }
        .date-picker-popper {
          z-index: 9999 !important;
        }
        .date-picker-popper .react-datepicker {
          z-index: 9999 !important;
        }
        .react-datepicker__triangle {
          z-index: 9999 !important;
        }
        .react-datepicker__header {
          background-color: rgb(30 41 59);
          border-bottom: 1px solid rgb(51 65 85);
          border-radius: 0.75rem 0.75rem 0 0;
          padding-top: 0.75rem;
        }
        .react-datepicker__current-month {
          color: rgb(255 255 255);
          font-weight: 600;
          padding-top: 0.5rem;
          padding-bottom: 0.5rem;
        }
        .react-datepicker__day-name {
          color: rgb(148 163 184);
        }
        .react-datepicker__day {
          color: rgb(255 255 255);
        }
        .react-datepicker__day:hover {
          background-color: rgb(51 65 85);
          color: rgb(255 255 255) !important;
        }
        .react-datepicker__day--selected {
          background-color: rgb(16 185 129);
          color: rgb(255 255 255);
        }
        .react-datepicker__day--selected:hover {
          background-color: rgb(5 150 105);
        }
        .react-datepicker__day--keyboard-selected {
          background-color: rgb(16 185 129 / 0.3);
        }
        .react-datepicker__day--today {
          font-weight: 600;
        }
        .react-datepicker__day--disabled {
          color: rgb(71 85 105);
          cursor: not-allowed;
        }
        .react-datepicker__navigation {
          top: 0.5rem;
          line-height: 1.5rem;
        }
        .react-datepicker__navigation-icon::before {
          border-color: rgb(148 163 184);
        }
        .react-datepicker__navigation:hover *::before {
          border-color: rgb(16 185 129);
        }
      `}</style>
    </div>
  );
}
