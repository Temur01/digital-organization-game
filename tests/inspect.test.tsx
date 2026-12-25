import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useGameStore } from '../src/app/store';
import { ui } from '../src/content/uz/ui';
import { MISSION_LIST, MISSIONS } from '../src/missions/data';
import { missionReducer } from '../src/missions/engine/missionReducer';
import { validateMission } from '../src/missions/engine/validateMission';
import { SimInspect } from '../src/sim/SimInspect';
import { CLOSE, READY, act, run } from './helpers';

beforeEach(() => useGameStore.setState({ toasts: [] }));

describe('dalillar oynasi', () => {
  const mission = MISSIONS['m7-ransomware'];

  it('belgi faqat belgilash rejimida, o‘yinchi bosganda topiladi; oddiy fayl — belgi emas', async () => {
    const user = userEvent.setup();
    const dispatch = vi.fn();
    const state = run('m7-ransomware', [READY, act('m7-computer')]);
    expect(state.cluesFound).toEqual([]);
    render(<SimInspect mission={mission} state={state} dispatch={dispatch} playerName="Bek" onClose={() => {}} view="screen" />);
    expect(screen.getByText(new RegExp(ui.sim.inspect.found(0, 2).replace('/', '\\/')))).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /hisobot\.xlsx\.qulf/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Belgilash rejimi/ }));
    await user.click(screen.getByRole('button', { name: 'logotip.png' }));
    expect(dispatch).not.toHaveBeenCalled();
    // Shu qatordagi vaqt katagi ham o‘sha belgi hisoblanadi
    await user.click(screen.getByRole('button', { name: 'Bugun, 19:09' }));
    expect(dispatch).toHaveBeenCalledWith({ type: 'FIND_CLUE', clueId: 'm7-c-ext' });
    await user.click(screen.getByRole('button', { name: ui.sim.inspect.decide }));
    expect(dispatch).toHaveBeenCalledWith({ type: 'OPEN_DECISION', decisionId: 'm7-d-first' });
  });

  it('suhbatdan keyin dalil ochiladi', () => {
    const m = MISSIONS['m11-stranger'];
    const talking = run('m11-stranger', [READY, act('m11-guest')]);
    expect(missionReducer(talking, CLOSE, m).activeOverlay).toEqual({ type: 'sim', app: 'inspect', view: 'guest' });
  });

  it('validator noto‘g‘ri dalilni ushlaydi', () => {
    const broken = structuredClone(MISSION_LIST.find((m) => m.id === 'm7-ransomware')!);
    broken.hotspots[0]!.action = { type: 'openSim', app: 'inspect', view: 'yo‘q' };
    broken.sim.inspect!.screen!.blocks = [{ kind: 'note', lines: [[{ text: 'oddiy' }]] }];
    const errors = validateMission(broken);
    expect(errors.some((e) => e.includes('topilmadi'))).toBe(true);
    expect(errors.some((e) => e.includes('xavf belgisi yo‘q'))).toBe(true);
  });
});
