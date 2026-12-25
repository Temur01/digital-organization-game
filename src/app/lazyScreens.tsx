import { Component, lazy, type ReactNode } from 'react';
import { ui } from '../content/uz/ui';
import { Button } from '../ui/Button';
import styles from '../screens/screens.module.css';

/** Three.js eng og‘ir bog‘liqlik: u faqat missiya boshlanganda yuklanadi. */
export const loadGameScreen = () => import('../screens/GameScreen');

export const GameScreen = lazy(() => loadGameScreen().then((m) => ({ default: m.GameScreen })));

// Asosiy yo‘lda kerak bo‘lmagan sahifalar: ochilgandagina yuklanadi
export const AuthScreen = lazy(() => import('../screens/AuthScreen').then((m) => ({ default: m.AuthScreen })));
export const ProfileScreen = lazy(() => import('../screens/ProfileScreen').then((m) => ({ default: m.ProfileScreen })));
export const QuizScreen = lazy(() => import('../screens/QuizScreen').then((m) => ({ default: m.QuizScreen })));
export const ShootingScreen = lazy(() => import('../screens/ShootingScreen').then((m) => ({ default: m.ShootingScreen })));
export const OrganizationScreen = lazy(() => import('../screens/OrganizationScreen').then((m) => ({ default: m.OrganizationScreen })));
export const GroupsScreen = lazy(() => import('../screens/GroupsScreen').then((m) => ({ default: m.GroupsScreen })));
export const LeaderboardScreen = lazy(() => import('../screens/LeaderboardScreen').then((m) => ({ default: m.LeaderboardScreen })));

// Mashq markazi
export const HubScreen = lazy(() => import('../screens/HubScreen').then((m) => ({ default: m.HubScreen })));
export const SocScreen = lazy(() => import('../screens/SocScreen').then((m) => ({ default: m.SocScreen })));
export const CasesScreen = lazy(() => import('../screens/CasesScreen').then((m) => ({ default: m.CasesScreen })));
export const LabScreen = lazy(() => import('../screens/LabScreen').then((m) => ({ default: m.LabScreen })));
export const DailyScreen = lazy(() => import('../screens/DailyScreen').then((m) => ({ default: m.DailyScreen })));
export const AchievementsScreen = lazy(() => import('../screens/AchievementsScreen').then((m) => ({ default: m.AchievementsScreen })));

export function ScreenFallback() {
  return (
    <p className={styles.loading} role="status">
      {ui.common.loading}
    </p>
  );
}

/** Kod bo‘lagi yuklanmasa (internet uzilgan, yangi versiya chiqqan) — oq ekran o‘rniga xabar */
export class ScreenBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className={styles.loading} role="alert">
        <p>{ui.game.loadFailed}</p>
        <Button onClick={() => window.location.reload()}>{ui.game.reload}</Button>
      </div>
    );
  }
}
