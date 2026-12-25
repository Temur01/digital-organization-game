import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { useGameStore } from '../src/app/store';
import { SHIFTS } from '../src/content/soc';
import { createDefaultProgress } from '../src/persistence/storage';
import { SocScreen } from '../src/screens/SocScreen';

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  // jsdom’da canvas yo‘q: konfetti o‘chiq
  document.documentElement.dataset.reducedMotion = 'true';
  useGameStore.setState({ progress: createDefaultProgress(), screen: 'soc' });
});

const inspect = (user: ReturnType<typeof userEvent.setup>, label: string) =>
  user.click(screen.getByRole('button', { name: new RegExp(`^${label}.*Tekshirish$`) }));

describe('Navbatchi smena ekrani', () => {
  it('smena boshidan hisobotgacha o‘ynaladi va natija bir marta saqlanadi', async () => {
    const user = userEvent.setup();
    render(<SocScreen />);
    await user.click(screen.getByRole('button', { name: 'Tonggi smenani boshlash' }));

    for (const alert of SHIFTS.tong.alerts) {
      expect(screen.getByRole('heading', { level: 2, name: alert.title })).toBeInTheDocument();
      const key = alert.evidence.filter((e) => e.finding).sort((a, b) => a.cost - b.cost)[0]!;
      await inspect(user, key.label);
      expect(screen.queryByText(key.finding!)).not.toBeInTheDocument();
      if (alert.truth === 'harmless') await user.click(screen.getByRole('radio', { name: /Zararsiz/ }));
      else {
        await user.click(screen.getByRole('radio', { name: /Chora kerak/ }));
        await user.click(screen.getByRole('radio', { name: alert.responses.find((r) => r.grade === 'best')!.text }));
      }
      await user.click(screen.getByRole('button', { name: 'Qarorni tasdiqlash' }));
      expect(screen.getByText(alert.habit)).toBeInTheDocument();
      const next = screen.queryByRole('button', { name: 'Keyingi ogohlantirish' });
      if (next) await user.click(next);
    }
    await user.dblClick(screen.getByRole('button', { name: 'Smenani topshirish' }));

    expect(screen.getByRole('heading', { level: 1, name: 'Tonggi smena: hisobot' })).toBeInTheDocument();
    expect(useGameStore.getState().progress.activities?.['soc:tong']).toMatchObject({ stars: 3, attempts: 1 });
    const row = screen.getByRole('button', { name: /Server xonasi eshigi tunda ochildi/ });
    expect(row).toHaveAttribute('aria-expanded', 'false');
    await user.click(row);
    expect(within(row.closest('li')!).getByText('Xodim o‘rnida nima qilasiz')).toBeInTheDocument();
  });

  it('noto‘g‘ri qaror izohlanadi va himoya kamayadi', async () => {
    const user = userEvent.setup();
    render(<SocScreen />);
    await user.click(screen.getByRole('button', { name: 'Kunduzgi smenani boshlash' }));
    const confirm = screen.getByRole('button', { name: 'Qarorni tasdiqlash' });
    expect(confirm).toBeDisabled();
    await user.click(screen.getByRole('radio', { name: /Zararsiz/ }));
    expect(screen.getByText(/Hali birorta dalil ochmadingiz/)).toBeInTheDocument();
    await user.click(confirm);
    const verdict = screen.getByRole('heading', { name: 'Haqiqiy tahdid o‘tkazib yuborildi' });
    expect(verdict).toHaveFocus();
    expect(screen.getByText('Himoya 25 ga tushdi')).toBeInTheDocument();
    // Qarordan keyin qolgan dalil vaqt olmaydi
    expect(screen.getAllByText('82 daqiqa')).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: /^Fayllar bilan amallar.*Ko‘rish$/ }));
    expect(screen.getByText('82 daqiqa')).toBeInTheDocument();
  });

  it('navbatda klaviatura bilan yuriladi, sahifa yangilansa smena davom etadi', async () => {
    const user = userEvent.setup();
    const first = render(<SocScreen />);
    await user.click(screen.getByRole('button', { name: 'Tungi smenani boshlash' }));
    const [a, b, c] = SHIFTS.tun.alerts;
    const item = (title: string) => screen.getByRole('button', { name: new RegExp(title) });
    item(a!.title).focus();
    await user.keyboard('{ArrowDown}j');
    expect(item(c!.title)).toHaveFocus();
    expect(item(c!.title)).toHaveAttribute('aria-current', 'true');
    await user.keyboard('k');
    expect(screen.getByRole('heading', { level: 2, name: b!.title })).toBeInTheDocument();
    await inspect(user, b!.evidence[0]!.label);
    expect(screen.getByText('72 daqiqa')).toBeInTheDocument();
    expect(screen.getByText(`${b!.evidence[0]!.label} ochildi. 72 daqiqa qoldi.`)).toHaveAttribute('role', 'status');
    first.unmount();

    render(<SocScreen />);
    expect(screen.getByText('72 daqiqa')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Smenalar' }));
    await user.click(screen.getByRole('button', { name: 'Tonggi smenani boshlash' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Yangisini boshlash' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Tonggi smena' })).toBeInTheDocument();
  });
});
