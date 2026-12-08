import { Link, useLocation } from 'react-router-dom';
import { t } from '../i18n';
import { gearPath } from './TabBar';

/**
 * Help and Settings, top right of every page head (1.7.0, as in Dangerous
 * Goods and Soundings): "?" opens Help, the gear opens Settings | About.
 * Both stay with the head as the page scrolls; neither prints.
 */
export function HeadTools() {
  const path = useLocation().pathname;
  const inSettings = path === '/settings' || path === '/settings/about';
  return (
    <div className="head-tools rv-noprint">
      <Link to="/help" className="head-tool" aria-label={t('headTools.help')} aria-current={path === '/help' ? 'page' : undefined}>
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" />
          <path d="M9.2 9.3a2.9 2.9 0 0 1 5.6 1c0 1.9-2.8 2.4-2.8 4" />
          <circle cx="12" cy="17.4" r="0.6" fill="currentColor" />
        </svg>
      </Link>
      <Link to="/settings" className="head-tool" aria-label={t('headTools.settings')} aria-current={inSettings ? 'page' : undefined}>
        <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
          <path fillRule="evenodd" d={gearPath(12, 12)} />
        </svg>
      </Link>
    </div>
  );
}
