import type { ComponentType } from 'react';
import type { LabId, LabTask, Points } from '../../lab/run';

export interface StageProps<T, A> {
  task: T;
  answer: A;
  onChange(answer: A): void;
  /** Javob yakunlandi: asbob natijani ko‘rsatadi va o‘zgarmaydi */
  settled: boolean;
}

export interface Experiment<T extends LabTask, A> {
  id: LabId;
  tasks: readonly T[];
  initial(task: T): A;
  ready(task: T, answer: A): boolean;
  grade(task: T, answer: A): Points;
  /** Aynan shu javobning oqibati */
  outcome?(task: T, answer: A, settled: boolean): string;
  Stage: ComponentType<StageProps<T, A>>;
  Free: ComponentType;
}
