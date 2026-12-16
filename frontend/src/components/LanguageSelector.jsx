import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Globe, Check, ChevronDown } from 'lucide-react';
import { LANGUAGES, getLanguageConfig } from '../i18n/languages';
import { changeAppLanguage } from '../i18n';

export default function LanguageSelector({ variant = 'desktop' }) {
  const { i18n, t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const currentLang = getLanguageConfig(i18n.language);

  // Close dropdown on outside click or escape key
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleSelect = async (code) => {
    await changeAppLanguage(code);
    setIsOpen(false);
  };

  // Mobile drawer inline variant
  if (variant === 'mobile') {
    return (
      <div className="w-full">
        <div className="flex items-center justify-between px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-ink-muted">
          <span className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-brand-700 dark:text-lime-400" />
            <span>{t('common.language', 'Language')}</span>
          </span>
          <span className="text-[10px] font-mono text-ink-subtle">{currentLang.code.toUpperCase()}</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5 p-1.5 mt-1 bg-surface-muted/60 rounded-xl border border-line">
          {LANGUAGES.map((lang) => {
            const isActive = (i18n.language || 'en').startsWith(lang.code);
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => handleSelect(lang.code)}
                className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer active:scale-[0.98] ${
                  isActive
                    ? 'bg-brand-800 text-white font-semibold shadow-xs'
                    : 'text-ink hover:bg-surface'
                }`}
              >
                <div className="flex flex-col text-left leading-tight">
                  <span className={`font-semibold ${isActive ? 'text-white' : 'text-ink'}`}>
                    {lang.nativeName}
                  </span>
                  <span className={`text-[10px] ${isActive ? 'text-brand-100' : 'text-ink-muted'}`}>
                    {lang.name}
                  </span>
                </div>
                {isActive && <Check className="w-3.5 h-3.5 shrink-0 text-lime-300" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Desktop Navbar button + dropdown
  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        id="farmdex-language-selector-btn"
        className={`h-9 inline-flex items-center gap-1.5 px-2.5 sm:px-3 rounded-lg border transition-all duration-200 text-xs font-medium cursor-pointer select-none active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
          isOpen
            ? 'bg-brand-50/80 dark:bg-brand-950/80 border-brand-300 dark:border-brand-700 text-brand-900 dark:text-lime-400'
            : 'bg-surface border-line text-ink hover:bg-surface-muted hover:border-line-strong'
        }`}
        title={t('common.selectLanguage', 'Select Language')}
      >
        <Globe className="w-4 h-4 text-brand-700 dark:text-lime-400 shrink-0" />
        <span className="font-semibold tracking-tight leading-none">
          {currentLang.nativeName}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-ink-subtle transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-brand-700 dark:text-lime-400' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label={t('common.selectLanguage', 'Select Language')}
          className="fixed inset-x-3 top-16 sm:inset-x-auto sm:top-auto sm:absolute sm:right-0 z-50 sm:mt-2 w-auto sm:w-72 origin-top-right rounded-2xl bg-surface p-2 shadow-popover border border-line focus:outline-none scale-in"
        >
          <div className="px-3 py-2 border-b border-line flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <Globe className="w-3.5 h-3.5 text-brand-700 dark:text-lime-400" />
              <span>{t('common.selectLanguage', 'Select Language')}</span>
            </div>
            <span className="text-[10px] text-ink-subtle uppercase tracking-wider font-mono">
              {t('common.languagesCount', { count: LANGUAGES.length, defaultValue: `${LANGUAGES.length} Languages` })}
            </span>
          </div>

          <div className="py-1 max-h-80 overflow-y-auto space-y-0.5">
            {LANGUAGES.map((lang) => {
              const isActive = (i18n.language || 'en').startsWith(lang.code);
              return (
                <button
                  key={lang.code}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  onClick={() => handleSelect(lang.code)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-brand-50 dark:bg-brand-950/90 text-brand-900 dark:text-lime-400 font-semibold border border-brand-200/70 dark:border-brand-800'
                      : 'text-ink hover:bg-surface-muted border border-transparent'
                  }`}
                >
                  <div className="flex flex-col">
                    <span className={`font-semibold text-sm leading-tight ${
                      isActive ? 'text-brand-900 dark:text-lime-400' : 'text-ink'
                    }`}>
                      {lang.nativeName}
                    </span>
                    <span className={`text-[11px] ${
                      isActive ? 'text-brand-700 dark:text-lime-300/80' : 'text-ink-muted'
                    }`}>
                      {lang.name}
                    </span>
                  </div>
                  {isActive ? (
                    <span className="flex items-center justify-center w-5 h-5 rounded-full bg-brand-800 dark:bg-lime-500 text-white dark:text-brand-950 text-xs shadow-xs">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  ) : (
                    <span className="text-[10px] text-ink-subtle font-mono">
                      {lang.code.toUpperCase()}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
