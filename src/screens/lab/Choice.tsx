import { Check, X } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { lab } from '../../content/uz/lab';
import styles from './lab.module.css';

export interface ChoiceOption<V extends string> {
  value: V;
  label: ReactNode;
  mark?: 'right' | 'wrong';
}

interface Props<V extends string> {
  legend: string;
  options: readonly ChoiceOption<V>[];
  value: readonly V[];
  onChange(value: V[]): void;
  multi?: boolean;
  disabled?: boolean;
  stacked?: boolean;
  mono?: boolean;
}

/** Haqiqiy radio/checkbox ustidagi tugmalar: klaviatura va ekran o‘quvchi o‘zi ishlaydi */
export function Choice<V extends string>({ legend, options, value, onChange, multi, disabled, stacked, mono }: Props<V>) {
  const name = useId();
  return (
    <fieldset className={styles.choice} disabled={disabled}>
      <legend>{legend}</legend>
      <div className={stacked ? styles.stacked : styles.options}>
        {options.map((o) => (
          <label key={o.value} className={[styles.option, mono ? styles.mono : ''].join(' ')} data-mark={o.mark}>
            <input
              type={multi ? 'checkbox' : 'radio'}
              name={name}
              checked={value.includes(o.value)}
              onChange={() => onChange(!multi ? [o.value] : value.includes(o.value) ? value.filter((v) => v !== o.value) : [...value, o.value])}
            />
            <span className={styles.dot} data-multi={multi || undefined} aria-hidden="true" />
            <span className={styles.optionText}>{o.label}</span>
            {o.mark && (
              <>
                {o.mark === 'right' ? <Check size="1.1em" aria-hidden="true" /> : <X size="1.1em" aria-hidden="true" />}
                <span className="visually-hidden">{o.mark === 'right' ? lab.right : lab.wrong}</span>
              </>
            )}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
