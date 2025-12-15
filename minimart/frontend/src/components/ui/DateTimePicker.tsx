import { Calendar, Clock } from 'lucide-react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';

interface DateTimePickerProps {
  value: string; // ISO datetime string or empty
  onChange: (value: string) => void;
  min?: string; // ISO datetime string
  placeholder?: string;
  className?: string;
  required?: boolean;
  label?: string;
  showTime?: boolean; // If false, only date picker
}

export function DateTimePicker({
  value,
  onChange,
  min,
  placeholder,
  className = '',
  required = false,
  label,
  showTime = true,
}: DateTimePickerProps) {
  const selectedDate = value ? new Date(value) : null;
  const minDate = min ? new Date(min) : undefined;

  const handleDateChange = (date: Date | null) => {
    if (date) {
      onChange(date.toISOString());
    } else {
      onChange('');
    }
  };

  const formatDisplayValue = () => {
    if (!value) return placeholder || (showTime ? 'Select date and time' : 'Select date');
    
    const date = new Date(value);
    const dateStr = date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    
    if (showTime) {
      const timeStr = date.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
      return `${dateStr} at ${timeStr}`;
    }
    
    return dateStr;
  };

  return (
    <div className={className}>
      {label && (
        <label className="block text-sm font-medium text-slate-300 mb-2">
          {label} {required && <span className="text-red-400">*</span>}
        </label>
      )}
      <div className="relative">
        {showTime ? (
          <Clock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none z-10" />
        ) : (
          <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none z-10" />
        )}
        <DatePicker
          selected={selectedDate}
          onChange={handleDateChange}
          minDate={minDate}
          showTimeSelect={showTime}
          timeIntervals={15}
          dateFormat={showTime ? 'dd MMM yyyy hh:mm aa' : 'dd MMM yyyy'}
          placeholderText={placeholder || (showTime ? 'Select date and time' : 'Select date')}
          className={`w-full pl-12 pr-4 py-2.5 sm:py-3 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all min-h-[44px] hover:border-slate-600 ${
            !value ? 'text-slate-500' : 'text-white'
          }`}
          wrapperClassName="w-full"
          required={required}
        />
      </div>
      <style>{`
        .react-datepicker-wrapper {
          width: 100%;
        }
        .react-datepicker__input-container input {
          background-color: rgb(30 41 59) !important;
          border: 1px solid rgb(51 65 85) !important;
          border-radius: 0.75rem !important;
          color: rgb(255 255 255) !important;
          padding: 0.625rem 1rem 0.625rem 3rem !important;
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
        .react-datepicker__time-container {
          border-left: 1px solid rgb(51 65 85);
        }
        .react-datepicker__time-container .react-datepicker__time {
          background-color: rgb(15 23 42);
        }
        .react-datepicker__time-container .react-datepicker__time .react-datepicker__time-box {
          width: 100%;
        }
        .react-datepicker__time-list-item {
          color: rgb(255 255 255);
        }
        .react-datepicker__time-list-item:hover {
          background-color: rgb(51 65 85);
        }
        .react-datepicker__time-list-item--selected {
          background-color: rgb(16 185 129);
          color: rgb(255 255 255);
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
