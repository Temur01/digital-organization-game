import { fieldLevel, type Mastery } from '../../progress/mastery';
import { FIELDS, type DefenseField } from '../../types/activity';
import { FIELD_ICONS } from './fieldIcons';
import styles from './girih.module.css';

const R = 100;
/** Sakkiz qirrali yulduz (ikki kvadrat) botiq burchaklarining radiusi */
const NOTCH = (R * Math.cos(Math.PI / 4)) / Math.cos(Math.PI / 8);

const at = (r: number, turns: number) => {
  const a = turns * 2 * Math.PI - Math.PI / 2;
  return `${(r * Math.cos(a)).toFixed(2)},${(r * Math.sin(a)).toFixed(2)}`;
};
const kite = (i: number, k: number) => [`0,0`, at(NOTCH * k, (i - 0.5) / 8), at(R * k, i / 8), at(NOTCH * k, (i + 0.5) / 8)].join(' ');
const ICON = 15;
const square = (r: number, turn: number) => [0, 1, 2, 3].map((i) => at(r, turn + i / 4)).join(' ');

interface Props {
  mastery?: Mastery;
  active?: DefenseField | null;
  label: string;
}

/** Girih qalqon: har bir bo‘lak — bitta himoya sohasi, to‘lish darajasi — mahorat */
export function GirihShield({ mastery, active, label }: Props) {
  return (
    <svg viewBox="-132 -132 264 264" className={styles.shield} role="img" aria-label={label}>
      <g className={styles.lattice}>
        <polygon points={square(130, 0)} />
        <polygon points={square(130, 1 / 8)} />
        <circle r="119" />
      </g>
      {FIELDS.map((f, i) => {
        const level = fieldLevel(mastery, f);
        const Icon = FIELD_ICONS[f];
        const [x, y] = at(119, i / 8)
          .split(',')
          .map(Number) as [number, number];
        return (
          <g key={f} className={[styles.sector, active === f ? styles.active : ''].join(' ')}>
            <polygon points={kite(i, 1)} className={styles.cell} />
            {/* Boshlangan soha juda kichik bo‘lsa ham ko‘rinib tursin */}
            {level > 0 && <polygon points={kite(i, 1)} className={styles.fill} style={{ transform: `scale(${(0.24 + 0.76 * level).toFixed(3)})` }} />}
            <circle cx={x} cy={y} r="13" className={styles.node} />
            <Icon x={x - ICON / 2} y={y - ICON / 2} width={ICON} height={ICON} className={styles.icon} aria-hidden="true" />
          </g>
        );
      })}
      <g className={styles.weave}>
        <polygon points={square(R * 0.5, 0)} />
        <polygon points={square(R * 0.5, 1 / 8)} />
      </g>
    </svg>
  );
}
