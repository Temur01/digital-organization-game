import { createHash } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import { LAB_TASKS } from '../src/content/lab';
import { ADDRESS_TASKS, BUILDER, TRUSTED } from '../src/content/lab/manzil';
import { DICTIONARY, MAX_CHIPS, PASSWORD_CHIPS, PASSWORD_TASKS, WORDS } from '../src/content/lab/parol';
import { ACCESS_TASKS, FREE_BOARD } from '../src/content/lab/ruxsat';
import { applyEdits, CIPHER_TASKS, EDITS, SENTENCE } from '../src/content/lab/shifr';
import { guessText, lab, timeText } from '../src/content/uz/lab';
import { auditAccess, cycleCell, gradeAccess, startGrid, type AccessGrid } from '../src/lab/access';
import { asciiHost, compareOwner, gradeAddress, parseAddress } from '../src/lab/address';
import { estimateFor, gradeCipher, gradePassword, weakerOf } from '../src/lab/grade';
import { axisPosition, crackSeconds, estimatePassword, rollWords, survives } from '../src/lab/password';
import { LAB_IDS, nextTask, runResult, startRun, submitAnswer, type LabTask } from '../src/lab/run';
import { checkSeal, readersOf, sealText } from '../src/lab/seal';
import { clearLabRun, loadLabRun, saveLabRun } from '../src/lab/session';
import { countFlipped, hexToBits, sha256 } from '../src/lab/sha256';

const est = (p: string, personal: string[] = []) => estimatePassword(p, DICTIONARY, personal);
const kinds = (p: string, personal: string[] = []) => est(p, personal).parts.map((x) => x.kind);

describe('parol: chamalash', () => {
  it('qoliplarni taniydi', () => {
    expect(kinds('Malika14031994!')).toEqual(['name', 'date', 'random']);
    expect(kinds('Malika1994', ['malika', '1994'])).toEqual(['personal', 'personal']);
    expect(kinds('P@r0l2026')).toEqual(['common', 'year']);
    expect(kinds('asdfgh')).toEqual(['sequence']);
    expect(kinds('tarvuzkema')).toEqual(['word', 'word']);
    expect(kinds('xK7$m9Tq')).toEqual(['random']);
  });

  it('bo‘laklar birga olinganda asl parolni beradi', () => {
    for (const p of ['Malika14031994!', 'kema-soat-kema', 'xK7$tarvuzqwerty', 'a', '99999999'])
      expect(
        est(p)
          .parts.map((x) => x.text)
          .join(''),
      ).toBe(p);
    expect(est('')).toEqual({ parts: [], log: 0 });
  });

  it('belgi soni emas, tasodif hal qiladi', () => {
    expect(est('P@r0l2026!').log).toBeLessThan(est('kema-lampa-soat-tarvuz').log);
    expect(est('soatkema').log).toBeLessThan(est('xK7$m9Tq').log);
    expect(est('kemakemakemakema').log).toBeLessThan(est('kemasoat').log);
    expect(est('tarvuz').log).toBeCloseTo(Math.log10(7776));
    expect(est('4718').log).toBeCloseTo(4);
  });

  it('uzun so‘zli parol qisqa murakkabidan oflayn hujumda uzoqroq turadi', () => {
    expect(survives(est('tarvuz-kema-sandiq-lampa-soat').log, 'offline', 10)).toBe(true);
    expect(survives(est('xK7$m9Tq').log, 'offline', 10)).toBe(false);
    expect(crackSeconds(9, 'offline')).toBeLessThan(crackSeconds(9, 'online'));
  });

  it('vaqt o‘qi 0…1 oralig‘ida va o‘sib boradi', () => {
    const points = [0, 1, 3600, 1e9, 1e30].map(axisPosition);
    expect(points[0]).toBe(0);
    expect(points.at(-1)).toBe(1);
    expect([...points].sort((a, b) => a - b)).toEqual(points);
  });

  it('tasodifiy so‘zlar takrorlanmaydi', () => {
    const words = rollWords(WORDS, 5, () => 0);
    expect(new Set(words).size).toBe(5);
  });

  it('vaqt va son matni', () => {
    expect(timeText(0.2)).toBe('bir zumda');
    expect(timeText(7200)).toBe('2 soat');
    expect(timeText(90 * 365.25 * 86_400)).toBe('90 yil');
    expect(timeText(1e18)).toContain('koinot');
    expect(guessText(Math.log10(36_600))).toBe('36 600 variant');
  });
});

describe('manzil: ajratish', () => {
  it.each([
    ['https://kompaniya.example/kirish', 'kompaniya.example'],
    ['https://hr.kompaniya.example/', 'kompaniya.example'],
    ['https://kompaniya.example.boshqa.example/kirish', 'boshqa.example'],
    ['https://kompaniya.example@boshqa.example/kirish', 'boshqa.example'],
    ['https://a@kompaniya.example@boshqa.example', 'boshqa.example'],
    ['https://boshqa.example/kompaniya.example/a?u=kompaniya.example', 'boshqa.example'],
    ['http://boshqa.example:8080/x', 'boshqa.example'],
    ['https://boshqa.example/@kompaniya.example', 'boshqa.example'],
  ])('%s egasi %s', (url, owner) => {
    const parsed = parseAddress(url)!;
    expect(parsed.owner).toBe(owner);
    expect(parsed.pieces.filter((p) => p.role === 'owner')).toHaveLength(1);
  });

  it('bo‘laklardan manzil qayta yig‘iladi', () => {
    for (const { url } of ADDRESS_TASKS) {
      expect(
        parseAddress(url)!
          .pieces.map((p) => p.lead + p.text + p.trail)
          .join(''),
      ).toBe(url);
    }
  });

  it('noto‘g‘ri manzil va boshqa zona rad etiladi', () => {
    for (const bad of ['kompaniya.example', 'ftp://a.example', 'https://example', 'https://a..example', 'https://a.test/'])
      expect(parseAddress(bad)).toBeNull();
  });

  it('o‘xshash nom turini aniqlaydi', () => {
    expect(BUILDER.owner.map((o) => compareOwner(o, TRUSTED))).toEqual(['same', 'extended', 'swap', 'script', 'other']);
    expect(asciiHost(BUILDER.owner[3])).toMatch(/^xn--/);
    expect(asciiHost(TRUSTED)).toBe(TRUSTED);
  });

  it('egasi va xulosa alohida baholanadi', () => {
    const url = 'https://kompaniya.example.boshqa.example/';
    expect(gradeAddress(url, TRUSTED, 2, 'other')).toBe(2);
    expect(gradeAddress(url, TRUSTED, 1, 'other')).toBe(1);
    expect(gradeAddress(url, TRUSTED, 1, 'ours')).toBe(0);
  });
});

describe('shifr: xesh va muhr', () => {
  it('SHA-256 ma’lum namunalarga mos', () => {
    expect(sha256('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    expect(sha256('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(sha256('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq')).toBe('248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1');
    for (const len of [55, 56, 63, 64, 65, 200]) {
      const text = 'o‘'.repeat(len);
      expect(sha256(text)).toBe(createHash('sha256').update(text).digest('hex'));
    }
  });

  it('bitta belgi bitlarning taxminan yarmini almashtiradi', () => {
    expect(hexToBits(sha256('a'))).toHaveLength(256);
    for (const e of EDITS) {
      const text = applyEdits(SENTENCE, [e.id]);
      expect(text).not.toBe(SENTENCE);
      const n = countFlipped(sha256(SENTENCE), sha256(text));
      expect(n).toBeGreaterThan(95);
      expect(n).toBeLessThan(161);
    }
  });

  it('muhr: o‘zgargan matn va begona imzo farqlanadi', () => {
    const seal = sealText('matn', 'Direktor');
    expect(checkSeal('matn', seal, 'Direktor')).toBe('valid');
    expect(checkSeal('matn!', seal, 'Direktor')).toBe('altered');
    expect(checkSeal('matn!', sealText('matn!', null), 'Direktor')).toBe('unsigned');
  });

  it('shifrlash yo‘lni yopadi, saytni emas', () => {
    expect(readersOf(false)).toContain('wifi');
    expect(readersOf(true)).toEqual(['site']);
  });
});

describe('ruxsat: stol', () => {
  const ideal = (board: typeof FREE_BOARD): AccessGrid => board.rows.map((r) => r.cells.map((c) => c.need));

  it('kerakli holat xatosiz, har bir og‘ish aniq oqibat beradi', () => {
    for (const board of [FREE_BOARD, ...ACCESS_TASKS.map((t) => t.board)]) {
      const good = ideal(board);
      expect(auditAccess(board, good)).toEqual([]);
      board.rows.forEach((r, row) =>
        r.cells.forEach((_, col) => {
          for (let i = 1, grid = good; i <= board.max; i++) {
            grid = cycleCell(board, grid, row, col);
            const [problem, ...rest] = auditAccess(board, grid);
            expect(rest).toEqual([]);
            expect(problem!.text.length, `${r.name} ${board.cols[col]}`).toBeGreaterThan(15);
          }
        }),
      );
    }
  });

  it('bitta xato yarim ball, ikkitasi nol', () => {
    const { board } = ACCESS_TASKS[0]!;
    const good = ideal(board);
    const one = cycleCell(board, good, 0, 0);
    expect([good, one, cycleCell(board, one, 1, 0)].map((g) => gradeAccess(board, g))).toEqual([2, 1, 0]);
  });
});

describe('ball', () => {
  const task = (id: string, tries: 1 | 2): LabTask => ({ id, tries, field: 'data', prompt: '', lesson: '' });
  const tasks = [task('a', 2), task('b', 1), task('c', 2)];

  it('ikkinchi urinish 1 ball beradi, yakunlangan javob qayta hisoblanmaydi', () => {
    let run = submitAnswer(startRun('shifr'), tasks, 0);
    expect(run).toMatchObject({ settled: false, tries: 1, points: [] });
    expect(nextTask(run)).toBe(run);
    run = submitAnswer(run, tasks, 2);
    expect(run.points).toEqual([1]);
    expect(submitAnswer(run, tasks, 2)).toBe(run);
    run = submitAnswer(nextTask(run), tasks, 1);
    run = submitAnswer(nextTask(run), tasks, 2);
    const result = runResult(run, tasks, '2026-01-01T00:00:00.000Z');
    expect(result).toMatchObject({ kind: 'lab', id: 'shifr', score: 4, maxScore: 6, stars: 1 });
    expect(result.answers!.map((a) => a.ok)).toEqual([false, false, true]);
  });
});

describe('sessiya', () => {
  beforeEach(() => sessionStorage.clear());
  const tasks = LAB_TASKS.manzil;

  it('saqlaydi va javobi berilgan topshiriqdan keyingisini ochadi', () => {
    saveLabRun(submitAnswer(startRun('manzil'), tasks, 1), tasks);
    expect(loadLabRun('manzil', tasks)).toEqual({ lab: 'manzil', index: 1, tries: 0, settled: false, points: [1] });
    expect(loadLabRun('parol', LAB_TASKS.parol)).toBeNull();
    clearLabRun('manzil');
    expect(loadLabRun('manzil', tasks)).toBeNull();
  });

  it('ishlatilgan urinish yangilashdan keyin ham saqlanadi', () => {
    saveLabRun(submitAnswer(startRun('parol'), LAB_TASKS.parol, 0), LAB_TASKS.parol);
    expect(loadLabRun('parol', LAB_TASKS.parol)?.tries).toBe(1);
  });

  it('buzilgan yoki eskirgan yozuvni tashlaydi', () => {
    const key = 'raqamli-qalqon:session:lab:manzil';
    const good = { lab: 'manzil', index: 1, tries: 0, settled: false, points: [2] };
    const ids = tasks.map((t) => t.id);
    for (const bad of [
      '{',
      'null',
      JSON.stringify({ v: 0, tasks: ids, run: good }),
      JSON.stringify({ v: 1, tasks: ['eski'], run: good }),
      JSON.stringify({ v: 1, tasks: ids, run: { ...good, points: [9] } }),
      JSON.stringify({ v: 1, tasks: ids, run: { ...good, index: 40 } }),
      JSON.stringify({ v: 1, tasks: ids, run: { ...good, points: [] } }),
    ]) {
      sessionStorage.setItem(key, bad);
      expect(loadLabRun('manzil', tasks)).toBeNull();
    }
  });
});

describe('kontent', () => {
  it('har tajribada 4–6 topshiriq, idlar takrorlanmaydi', () => {
    for (const id of LAB_IDS) {
      const tasks = LAB_TASKS[id];
      expect(tasks.length).toBeGreaterThanOrEqual(4);
      expect(tasks.length).toBeLessThanOrEqual(6);
      expect(new Set(tasks.map((t) => t.id)).size).toBe(tasks.length);
      for (const t of tasks) {
        expect(t.lesson.length).toBeGreaterThan(40);
        if (t.tries === 2) expect(t.hint, t.id).toBeTruthy();
      }
    }
  });

  it('faqat .example hostlar', () => {
    const text = JSON.stringify([LAB_TASKS, BUILDER, FREE_BOARD, lab]);
    for (const [, host] of text.matchAll(/https?:\/\/([^/"\s]+)/g)) if (host!.includes('.')) expect(host).toMatch(/\.example$/);
    expect(text).not.toMatch(/\b[a-z-]+\.(com|uz|ru|net|org)\b/);
  });

  it('yig‘ish topshiriqlarini bo‘laklar bilan bajarsa bo‘ladi, bo‘sh yoki shaxsiy parol yetmaydi', () => {
    const words = PASSWORD_CHIPS.filter((c) => c.group === 'words').map((c) => c.text);
    for (const t of PASSWORD_TASKS.filter((x) => x.type === 'build')) {
      expect(words.length).toBeLessThanOrEqual(MAX_CHIPS);
      expect(gradePassword(t, words)).toBe(2);
      expect(gradePassword(t, ['Malika', '14031994', '1994', '!'])).toBe(0);
      expect(gradePassword(t, ['P@r0l', '2026', '!'])).toBe(0);
    }
    expect(
      gradePassword(
        PASSWORD_TASKS.find((t) => t.id === 'offline-10')!,
        ['xK7$', 'm9Tq'],
      ),
    ).toBe(0);
  });

  it('har bir bo‘lak hisobda tasodifan boshqa narsa bo‘lib qolmaydi', () => {
    for (const c of PASSWORD_CHIPS) {
      const kindsOf = estimateFor(c.text).parts.map((p) => p.kind);
      if (c.group === 'words') expect(kindsOf).toEqual(['word']);
      if (c.group === 'random') expect(kindsOf).toEqual(['random']);
      if (c.group === 'personal') expect(kindsOf).toEqual(['personal']);
    }
  });

  it('to‘g‘ri javoblar doim birinchi yoki eng uzun emas', () => {
    const weaker = PASSWORD_TASKS.flatMap((t) => (t.type === 'weaker' ? [t.options.findIndex((o) => o.text === weakerOf(t.options))] : []));
    expect(new Set(weaker).size).toBeGreaterThan(1);
    const flip = CIPHER_TASKS.find((t) => t.type === 'flip')!;
    if (flip.type !== 'flip') throw new Error('flip yo‘q');
    const right = flip.options.find((o) => o.id === flip.answer)!;
    expect(flip.options[0]).not.toBe(right);
    expect(Math.max(...flip.options.map((o) => o.label.length))).toBeGreaterThan(right.label.length);
    expect(new Set(ADDRESS_TASKS.map((t) => parseAddress(t.url)!.owner === TRUSTED)).size).toBe(2);
  });

  it('o‘zgartirilgan hujjat faqat bitta va u javob', () => {
    for (const t of CIPHER_TASKS) {
      if (t.type === 'seal') expect(t.docs.filter((d) => d.sealed !== d.current).map((d) => d.id)).toEqual([t.answer]);
      if (t.type === 'wire') expect(gradeCipher(t, readersOf(t.encrypted))).toBe(2);
      if (t.type === 'tools') expect(new Set(t.jobs.map((j) => j.answer)).size).toBe(3);
    }
  });

  it('ruxsat topshiriqlari boshlang‘ich holatda yechilmagan', () => {
    for (const t of ACCESS_TASKS) {
      expect(gradeAccess(t.board, startGrid(t.board)), t.id).toBeLessThan(2);
      for (const r of t.board.rows) expect(r.cells).toHaveLength(t.board.cols.length);
    }
  });
});
