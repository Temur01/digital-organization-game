import type { Shift, ShiftId } from '../../soc/types';
import { kun } from './kun';
import { tong } from './tong';
import { tun } from './tun';

export const SHIFTS: Record<ShiftId, Shift> = { tong, kun, tun };
