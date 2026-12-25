import { render } from '@testing-library/react';
import type { ComponentType } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useAuthStore } from '../src/app/auth';
import { useGameStore } from '../src/app/store';
import { MISSION_LIST, MISSIONS } from '../src/missions/data';
import { buildResult } from '../src/missions/engine/missionReducer';
import { createDefaultProgress, normalize } from '../src/persistence/storage';
import { AchievementsScreen } from '../src/screens/AchievementsScreen';
import { BriefingScreen } from '../src/screens/BriefingScreen';
import { CasesScreen } from '../src/screens/CasesScreen';
import { CharacterSelectScreen } from '../src/screens/CharacterSelectScreen';
import { DailyScreen } from '../src/screens/DailyScreen';
import { HubScreen } from '../src/screens/HubScreen';
import { LabScreen } from '../src/screens/LabScreen';
import { LeaderboardScreen } from '../src/screens/LeaderboardScreen';
import { MissionMapScreen } from '../src/screens/MissionMapScreen';
import { QuizScreen } from '../src/screens/QuizScreen';
import { ResultScreen } from '../src/screens/ResultScreen';
import { SettingsScreen } from '../src/screens/SettingsScreen';
import { ShootingScreen } from '../src/screens/ShootingScreen';
import { SocScreen } from '../src/screens/SocScreen';
import { TitleScreen } from '../src/screens/TitleScreen';
import { SAFE_SCRIPTS, run } from './helpers';

const nameOf = (el: Element) =>
  (
    el.getAttribute('aria-label') ||
    (el.getAttribute('aria-labelledby') && document.getElementById(el.getAttribute('aria-labelledby')!)?.textContent) ||
    (el instanceof HTMLInputElement && [...(el.labels ?? [])].map((l) => l.textContent).join(' ')) ||
    el.textContent ||
    ''
  ).trim();

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  useAuthStore.setState({ status: 'guest', profile: null, configured: false });
  const id = 'm12-bank-call';
  useGameStore.setState({
    progress: {
      ...createDefaultProgress(),
      selectedCharacter: 'bek',
      missions: normalize({ [MISSION_LIST[0]!.id]: { status: 'completed', attempts: 1, bestScore: 40, bestStars: 3 } }),
    },
    briefingMissionId: 'm2-suspicious-file',
    lastResult: buildResult(run(id, SAFE_SCRIPTS[id]), MISSIONS[id]),
    toasts: [],
  });
});

describe('qulaylik (a11y): asosiy ekranlar', () => {
  it.each<[string, ComponentType]>([
    ['bosh menyu', TitleScreen],
    ['qahramon tanlash', CharacterSelectScreen],
    ['xarita', MissionMapScreen],
    ['brifing', BriefingScreen],
    ['natija', ResultScreen],
    ['sozlamalar', SettingsScreen],
    ['sinov', QuizScreen],
    ['nishonlar zali', ShootingScreen],
    ['mashq markazi', HubScreen],
    ['navbatchi smena', SocScreen],
    ['kiber tergov', CasesScreen],
    ['laboratoriya', LabScreen],
    ['kunlik mashq', DailyScreen],
    ['yutuqlar', AchievementsScreen],
    ['reyting', LeaderboardScreen],
  ])('%s — bitta h1, main, nomlangan tugmalar, haqiqiy havola yo‘q', (_name, Screen) => {
    const { container } = render(<Screen />);
    expect(container.querySelectorAll('main')).toHaveLength(1);
    expect(container.querySelectorAll('h1')).toHaveLength(1);
    expect(container.querySelector('a[href]')).toBeNull();
    for (const el of container.querySelectorAll('button, input')) expect(nameOf(el), el.outerHTML.slice(0, 120)).not.toBe('');
    for (const img of container.querySelectorAll('img')) expect(img.hasAttribute('alt')).toBe(true);
    for (const el of container.querySelectorAll('[tabindex]')) expect(Number(el.getAttribute('tabindex'))).toBeLessThanOrEqual(0);
    const ids = [...container.querySelectorAll('[id]')].map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const el of container.querySelectorAll('[aria-labelledby]'))
      for (const ref of el.getAttribute('aria-labelledby')!.split(' ')) expect(document.getElementById(ref), ref).not.toBeNull();
  });
});
