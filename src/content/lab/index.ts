import type { LabId, LabTask } from '../../lab/run';
import { ADDRESS_TASKS } from './manzil';
import { PASSWORD_TASKS } from './parol';
import { ACCESS_TASKS } from './ruxsat';
import { CIPHER_TASKS } from './shifr';

export const LAB_TASKS: Record<LabId, readonly LabTask[]> = {
  parol: PASSWORD_TASKS,
  manzil: ADDRESS_TASKS,
  shifr: CIPHER_TASKS,
  ruxsat: ACCESS_TASKS,
};
