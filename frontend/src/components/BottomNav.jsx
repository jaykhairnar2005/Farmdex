import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Home, Store, Sprout, Handshake, Package, MessageSquare, ShieldCheck, LogIn, Sparkles, LayoutDashboard, Truck
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useSocket } from '../context/SocketContext';

/**
 * FarmDex Mobile Bottom Navigation
 * Thumb-friendly, accessible quick navigation for smartphone users (farmers & buyers).
 * Fixed at the bottom of the viewport on screens < lg (1024px).
 */
export default function BottomNav() {
  const { t } = useTranslation();
  const { user, isAuthenticated } = useAuth();
  const { unreadMessagesCount } = useSocket();
  const location = useLocation();

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  // Build role-specific tabs
  let tabs = [];

  if (!isAuthenticated) {
    tabs = [
      { to: '/', label: t('nav.home', 'Home'), icon: Home },
      { to: '/marketplace', label: t('nav.marketShort', 'Market'), icon: Store },
      { to: '/login', label: t('nav.signIn', 'Sign In'), icon: LogIn },
      { to: '/register', label: t('nav.getStarted', 'Register'), icon: Sparkles },
    ];
  } else if (user?.role === 'FARMER') {
    tabs = [
      { to: '/', label: t('nav.dashboard', 'Desk'), icon: LayoutDashboard },
      { to: '/marketplace', label: t('nav.marketShort', 'Market'), icon: Store },
      { to: '/my-listings', label: t('nav.produceShort', 'Produce'), icon: Sprout },
      { to: '/offers', label: t('nav.offers', 'Offers'), icon: Handshake },
      { to: '/orders', label: t('nav.orders', 'Orders'), icon: Truck },
    ];
  } else if (user?.role === 'BUYER') {
    tabs = [
      { to: '/', label: t('nav.home', 'Home'), icon: LayoutDashboard },
      { to: '/marketplace', label: t('nav.marketShort', 'Market'), icon: Store },
      { to: '/offers', label: t('nav.myOffers', 'Offers'), icon: Handshake },
      { to: '/orders', label: t('nav.orders', 'Orders'), icon: Package },
      { to: '/messages', label: t('nav.chatShort', 'Chat'), icon: MessageSquare, badge: unreadMessagesCount },
    ];
  } else if (user?.role === 'ADMIN') {
    tabs = [
      { to: '/', label: t('nav.home', 'Home'), icon: Home },
      { to: '/admin', label: t('nav.admin', 'Admin'), icon: ShieldCheck },
      { to: '/marketplace', label: t('nav.marketShort', 'Market'), icon: Store },
      { to: '/orders', label: t('nav.orders', 'Orders'), icon: Package },
      { to: '/messages', label: t('nav.chatShort', 'Chat'), icon: MessageSquare, badge: unreadMessagesCount },
    ];
  }

  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed bottom-0 inset-x-0 z-40 bg-surface/95 dark:bg-surface/95 backdrop-blur-lg border-t border-line lg:hidden bottom-nav-safe shadow-[0_-4px_16px_rgba(0,0,0,0.06)]"
    >
      <div className="flex items-center justify-around max-w-lg mx-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = isActive(tab.to);

          return (
            <Link
              key={tab.to}
              to={tab.to}
              className={[
                'flex-1 relative flex flex-col items-center justify-center py-2 px-1 min-h-[54px] select-none transition-all duration-150',
                active
                  ? 'text-brand-800 dark:text-lime-400 font-bold'
                  : 'text-ink-subtle hover:text-ink font-medium',
              ].join(' ')}
            >
              <div className="relative">
                <Icon
                  className={[
                    'w-5 h-5 transition-transform duration-150',
                    active ? 'scale-110 stroke-[2.4]' : 'stroke-[1.8]',
                  ].join(' ')}
                />
                {tab.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 bg-brand-800 dark:bg-lime-500 text-white dark:text-brand-950 font-extrabold rounded-full text-[10px] flex items-center justify-center shadow-xs">
                    {tab.badge > 99 ? '99+' : tab.badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] tracking-tight mt-1 line-clamp-1">
                {tab.label}
              </span>
              {active && (
                <span className="w-1 h-1 rounded-full bg-brand-800 dark:bg-lime-400 absolute bottom-1" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
