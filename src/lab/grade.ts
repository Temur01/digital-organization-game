import { DICTIONARY, PASSWORD_OWNER, type PasswordTask } from '../content/lab/parol';
import type { CipherTask } from '../content/lab/shifr';
import { estimatePassword, survives } from './password';
import { readersOf, sameSet } from './seal';

export const estimateFor = (text: string, personal: readonly string[] = PASSWORD_OWNER.personal) => estimatePassword(text, DICTIONARY, personal);

export const weakerOf = (options: readonly { text: string }[]) =>
  options.reduce((a, b) => (estimateFor(b.text, []).log < estimateFor(a.text, []).log ? b : a)).text;

/** «build» — bo‘laklar matni, «weaker» — tanlangan parol, «reuse» — hisob idlari */
export function gradePassword(task: PasswordTask, answer: readonly string[]): 0 | 2 {
  if (task.type === 'build') return survives(estimateFor(answer.join('')).log, task.attack, task.years) ? 2 : 0;
  if (task.type === 'weaker') return answer[0] === weakerOf(task.options) ? 2 : 0;
  const change = task.accounts.filter((a) => a.change).map((a) => a.id);
  return sameSet(answer, change) ? 2 : 0;
}

/** «tools» topshirig‘ida javob — «ish:vosita» juftlari */
export function gradeCipher(task: CipherTask, answer: readonly string[]): 0 | 2 {
  const expected = task.type === 'wire' ? readersOf(task.encrypted) : task.type === 'tools' ? task.jobs.map((j) => `${j.id}:${j.answer}`) : [task.answer];
  return sameSet(answer, expected) ? 2 : 0;
}
