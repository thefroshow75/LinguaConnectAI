import React from 'react';
import { LANGUAGE_OPTIONS } from '../constants';
import type { LanguageOption } from '../types';

interface LanguageSelectorProps {
  selectedLanguage: LanguageOption;
  onLanguageChange: (language: LanguageOption) => void;
  disabled: boolean;
}

const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  selectedLanguage,
  onLanguageChange,
  disabled,
}) => {
  const handleChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const selected = LANGUAGE_OPTIONS.find(lang => lang.code === event.target.value);
    if (selected) {
      onLanguageChange(selected);
    }
  };

  return (
    <div className="flex flex-col sm:flex-row items-center justify-center gap-2">
      <label htmlFor="language-select" className="text-slate-300 font-medium">
        I want to practice:
      </label>
      <select
        id="language-select"
        value={selectedLanguage.code}
        onChange={handleChange}
        disabled={disabled}
        className="bg-slate-700 border border-slate-600 text-white text-sm rounded-lg focus:ring-cyan-500 focus:border-cyan-500 block w-full sm:w-auto p-2.5 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {LANGUAGE_OPTIONS.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.name}
          </option>
        ))}
      </select>
    </div>
  );
};

export default LanguageSelector;
