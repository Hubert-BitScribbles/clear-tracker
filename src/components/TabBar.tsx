import { NavLink } from 'react-router-dom';
import './TabBar.css';
import { t, type Key } from '../i18n';
import { StatusLine } from './StatusLine';

// Tabs as in the native app/(tabs)/_layout.tsx: same titles, and icons drawn
// to resemble its SF Symbols (calendar, chart.bar.fill, star.fill). From
// 1.7.0 the fourth tab is Support (heart); Settings is the gear in each page head.
// Native tints the active tab with the Expo template's colour; here it's
// the app's --primary, so it also follows the theme and high contrast.

/** Polygon for a filled star, points computed rather than hand-typed. */
function starPoints(cx: number, cy: number, outer: number, inner: number): string {
  return Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
  }).join(' ');
}

/** Gear outline with 8 teeth plus a centre hole (evenodd fill). Also the page heads' Settings button. */
export function gearPath(cx: number, cy: number): string {
  const teeth = 8;
  const rOuter = 10;
  const rInner = 7.6;
  const pts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const base = (Math.PI * 2 * i) / teeth;
    const half = Math.PI / teeth;
    for (const [a, r] of [
      [base - half * 0.55, rInner],
      [base - half * 0.35, rOuter],
      [base + half * 0.35, rOuter],
      [base + half * 0.55, rInner],
    ] as const) {
      pts.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`);
    }
  }
  const hole = 3.4;
  return `M${pts.join('L')}Z M${cx + hole},${cy} a${hole},${hole} 0 1,0 ${-2 * hole},0 a${hole},${hole} 0 1,0 ${2 * hole},0Z`;
}

const icons = {
  calendar: (
    <>
      <path d="M5 4h14a2.5 2.5 0 0 1 2.5 2.5V8h-19V6.5A2.5 2.5 0 0 1 5 4Z" />
      <path
        fillRule="evenodd"
        d="M2.5 8.5h19v10A2.5 2.5 0 0 1 19 21H5a2.5 2.5 0 0 1-2.5-2.5v-10Zm1.8 1.5v8.5c0 .4.3.7.7.7h14c.4 0 .7-.3.7-.7V10H4.3Z"
      />
      <rect x="6" y="11.5" width="2.4" height="2.2" rx=".5" />
      <rect x="10.8" y="11.5" width="2.4" height="2.2" rx=".5" />
      <rect x="15.6" y="11.5" width="2.4" height="2.2" rx=".5" />
      <rect x="6" y="15.4" width="2.4" height="2.2" rx=".5" />
      <rect x="10.8" y="15.4" width="2.4" height="2.2" rx=".5" />
    </>
  ),
  trends: (
    <>
      <rect x="3" y="12" width="4.5" height="9" rx="1.2" />
      <rect x="9.75" y="7" width="4.5" height="14" rx="1.2" />
      <rect x="16.5" y="3" width="4.5" height="18" rx="1.2" />
    </>
  ),
  milestones: <polygon points={starPoints(12, 12.6, 10.2, 4.3)} strokeLinejoin="round" />,
  // Support (1.7.0, in Settings' place): a heart, for help lines and programmes.
  support: <path d="M12 20.6 10.6 19.3C5.6 14.8 2.5 12 2.5 8.4 2.5 5.6 4.7 3.4 7.5 3.4c1.6 0 3.1.7 4.5 2 1.4-1.3 2.9-2 4.5-2 2.8 0 5 2.2 5 5 0 3.6-3.1 6.4-8.1 10.9L12 20.6Z" />,
};

const tabs = [
  { to: '/', label: 'tabs.checkin', icon: icons.calendar },
  { to: '/trends', label: 'tabs.trends', icon: icons.trends },
  { to: '/milestones', label: 'tabs.milestones', icon: icons.milestones },
  { to: '/support', label: 'tabs.support', icon: icons.support },
] as const satisfies readonly { to: string; label: Key; icon: unknown }[];

export function TabBar() {
  return (
    <nav className="tabbar" aria-label={t('tabs.main')}>
      {/* Fixed just above the tabs; inside the nav so it sits in a landmark. */}
      <StatusLine />
      <ul>
        {tabs.map((tab) => (
          <li key={tab.to}>
            <NavLink to={tab.to} end={tab.to === '/'} className="tab">
              <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true">
                {tab.icon}
              </svg>
              <span>{t(tab.label)}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
