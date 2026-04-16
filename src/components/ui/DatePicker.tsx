import React, { useState, useRef, useEffect, useCallback } from 'react';
import { DayPicker } from 'react-day-picker';
import { format, parse, isValid } from 'date-fns';
import styles from './DatePicker.module.css';

interface DatePickerProps {
  label?: string;
  value: string; // ISO date string "YYYY-MM-DD"
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
  placeholder?: string;
  minDate?: Date;
  maxDate?: Date;
}

const DatePicker: React.FC<DatePickerProps> = ({
  label,
  value,
  onChange,
  error,
  required,
  placeholder = 'Select date',
  minDate,
  maxDate,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const selectedDate = value
    ? parse(value, 'yyyy-MM-dd', new Date())
    : undefined;

  const displayValue = selectedDate && isValid(selectedDate)
    ? format(selectedDate, 'MMM d, yyyy')
    : '';

  const handleDaySelect = useCallback(
    (day: Date | undefined) => {
      if (day) {
        onChange(format(day, 'yyyy-MM-dd'));
      }
      setIsOpen(false);
    },
    [onChange]
  );

  // Close on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen]);

  const inputId = label?.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className={styles.wrapper} ref={wrapperRef}>
      {label && (
        <label htmlFor={inputId} className={styles.label}>
          {label}
        </label>
      )}
      <button
        type="button"
        id={inputId}
        className={`${styles.trigger} ${error ? styles.triggerError : ''}`}
        onClick={() => setIsOpen(!isOpen)}
        aria-required={required}
      >
        {displayValue || <span className={styles.placeholder}>{placeholder}</span>}
      </button>
      {error && <p className={styles.error}>{error}</p>}
      {isOpen && (
        <div className={styles.dropdown}>
          <DayPicker
            mode="single"
            selected={selectedDate}
            onSelect={handleDaySelect}
            defaultMonth={selectedDate}
            captionLayout="dropdown"
            hideNavigation
            startMonth={minDate ?? new Date(1920, 0)}
            endMonth={maxDate ?? new Date()}
            disabled={[
              ...(minDate ? [{ before: minDate }] : []),
              ...(maxDate ? [{ after: maxDate }] : []),
            ]}
            classNames={{
              root: styles.calendar,
              months: styles.months,
              month_caption: styles.monthCaption,
              caption_label: styles.captionLabelHidden,
              dropdowns: styles.dropdowns,
              dropdown_root: styles.dropdownRoot,
              dropdown: styles.dropdownSelect,
              weekdays: styles.weekdays,
              weekday: styles.weekday,
              weeks: styles.weeks,
              week: styles.week,
              day: styles.day,
              day_button: styles.dayButton,
              selected: styles.selected,
              today: styles.today,
              outside: styles.outside,
              disabled: styles.disabled,
            }}
          />
        </div>
      )}
    </div>
  );
};

export default DatePicker;
