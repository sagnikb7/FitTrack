import React, { useState, useRef, useEffect, useMemo } from 'react';
import styles from './SearchSelect.module.css';

interface SearchSelectOption {
  value: string;
  label: string;
  category?: string;
}

interface SearchSelectProps {
  options: SearchSelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
}

const SearchSelect: React.FC<SearchSelectProps> = ({
  options,
  value,
  onChange,
  placeholder = 'Search...',
  label,
}) => {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedOption = options.find((o) => o.value === value);

  const filtered = useMemo(() => {
    if (!query.trim()) return options;
    const lower = query.toLowerCase();
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(lower) ||
        (o.category && o.category.toLowerCase().includes(lower))
    );
  }, [options, query]);

  const grouped = useMemo(() => {
    const map = new Map<string, SearchSelectOption[]>();
    for (const opt of filtered) {
      const cat = opt.category ?? '';
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat)!.push(opt);
    }
    return map;
  }, [filtered]);

  const showCustom =
    query.trim() !== '' &&
    !options.some((o) => o.label.toLowerCase() === query.trim().toLowerCase());

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (val: string) => {
    onChange(val);
    setQuery('');
    setIsOpen(false);
  };

  const handleCustom = () => {
    const trimmed = query.trim();
    if (trimmed) {
      onChange(trimmed);
      setQuery('');
      setIsOpen(false);
    }
  };

  const handleFocus = () => {
    setIsOpen(true);
    if (selectedOption) {
      setQuery('');
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value);
    if (!isOpen) setIsOpen(true);
  };

  return (
    <div className={styles.wrapper} ref={wrapperRef}>
      {label && <span className={styles.label}>{label}</span>}
      <div className={styles.inputContainer}>
        <input
          ref={inputRef}
          type="text"
          className={styles.input}
          placeholder={selectedOption ? selectedOption.label : placeholder}
          value={isOpen ? query : selectedOption?.label ?? ''}
          onChange={handleInputChange}
          onFocus={handleFocus}
          readOnly={!isOpen}
        />
      </div>
      {isOpen && (
        <div className={styles.dropdown}>
          {filtered.length === 0 && !showCustom && (
            <div className={styles.noResults}>No results found</div>
          )}
          {Array.from(grouped.entries()).map(([category, items]) => (
            <React.Fragment key={category}>
              {category && (
                <div className={styles.categoryLabel}>{category}</div>
              )}
              {items.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={styles.option}
                  onClick={() => handleSelect(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </React.Fragment>
          ))}
          {showCustom && (
            <button
              type="button"
              className={styles.optionCustom}
              onClick={handleCustom}
            >
              Add custom: &quot;{query.trim()}&quot;
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchSelect;
