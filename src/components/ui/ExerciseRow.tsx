import React from 'react';
import { ArrowUp, ArrowDown, X } from 'lucide-react';
import styles from './ExerciseRow.module.css';

interface ExerciseRowProps {
  exerciseName: string;
  sets: number;
  reps: number;
  weight?: string;
  order: number;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onDelete?: () => void;
  isFirst?: boolean;
  isLast?: boolean;
  readOnly?: boolean;
}

const ExerciseRow: React.FC<ExerciseRowProps> = ({
  exerciseName,
  sets,
  reps,
  weight,
  order,
  onMoveUp,
  onMoveDown,
  onDelete,
  isFirst = false,
  isLast = false,
  readOnly = false,
}) => {
  const detailParts = [`${sets} x ${reps}`];
  if (weight) {
    detailParts.push(weight);
  }

  return (
    <div className={styles.row}>
      <span className={styles.order}>{order}</span>
      <div className={styles.info}>
        <span className={styles.name}>{exerciseName}</span>
        <span className={styles.details}>{detailParts.join(' - ')}</span>
      </div>
      {!readOnly && (
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={onMoveUp}
            disabled={isFirst}
            aria-label="Move up"
            title="Move up"
          >
            <ArrowUp size={16} />
          </button>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={onMoveDown}
            disabled={isLast}
            aria-label="Move down"
            title="Move down"
          >
            <ArrowDown size={16} />
          </button>
          <button
            type="button"
            className={styles.deleteBtn}
            onClick={onDelete}
            aria-label="Delete"
            title="Delete"
          >
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
};

export default ExerciseRow;
