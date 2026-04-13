import React from 'react';
import styles from './DayTabs.module.css';

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface DayTabsProps {
  selectedDay: number;
  onSelectDay: (day: number) => void;
  dayData?: (boolean | number)[];
}

const DayTabs: React.FC<DayTabsProps> = ({
  selectedDay,
  onSelectDay,
  dayData,
}) => {
  return (
    <div className={styles.container} role="tablist">
      {DAY_LABELS.map((label, index) => {
        const isSelected = selectedDay === index;
        const hasData = dayData
          ? typeof dayData[index] === 'number'
            ? (dayData[index] as number) > 0
            : Boolean(dayData[index])
          : false;

        return (
          <button
            key={label}
            role="tab"
            aria-selected={isSelected}
            className={`${styles.tab} ${isSelected ? styles.tabSelected : ''}`}
            onClick={() => onSelectDay(index)}
            type="button"
          >
            {label}
            {hasData && <span className={styles.indicator} />}
          </button>
        );
      })}
    </div>
  );
};

export default DayTabs;
