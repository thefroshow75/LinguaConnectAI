import React from 'react';

interface ApiKeySelectorProps {
  onSelectApiKey: () => void;
}

const ApiKeySelector: React.FC<ApiKeySelectorProps> = ({ onSelectApiKey }) => {
  return (
    <div className="flex items-center justify-center h-screen bg-slate-900">
      <div className="max-w-md p-8 text-center bg-slate-800 rounded-xl shadow-2xl shadow-cyan-500/10">
        <h2 className="text-2xl font-bold mb-4 text-cyan-400">Welcome to LinguaConnect AI</h2>
        <p className="text-slate-300 mb-6">
          To begin your language practice session, please select your API key. This is required to connect to the Gemini Live service.
        </p>
        <p className="text-sm text-slate-400 mb-6">
          For information about billing, please visit the{' '}
          <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="text-cyan-500 hover:underline">
            official documentation
          </a>.
        </p>
        <button
          onClick={onSelectApiKey}
          className="w-full bg-cyan-600 text-white font-bold py-3 px-6 rounded-lg hover:bg-cyan-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-800 focus:ring-cyan-500 transition-colors duration-300"
        >
          Select Your API Key
        </button>
      </div>
    </div>
  );
};

export default ApiKeySelector;
