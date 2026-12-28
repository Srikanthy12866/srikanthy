import React from 'react';
import { useTranslation } from 'react-i18next';
import { Dropdown } from '../ui';
import './style.css';

const LANGUAGES = [
  { value: 'en', label: '🇺🇸 English' },
  { value: 'te', label: '🇮🇳 తెలుగు' },
  { value: 'hi', label: '🇮🇳 हिंदी' },
];

const LanguageSwitcher = () => {
  const { i18n } = useTranslation();

  return (
    <Dropdown
      className="language-switcher nav_ac"
      selectClassName="language-select"
      aria-label="Select language"
      value={i18n.language}
      onChange={(e) => i18n.changeLanguage(e.target.value)}
      options={LANGUAGES}
    />
  );
};

export default LanguageSwitcher;