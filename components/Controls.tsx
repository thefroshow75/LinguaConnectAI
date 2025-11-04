import React from 'react';
import { MicrophoneIcon } from './icons/MicrophoneIcon';
import type { SessionStatus } from '../types';

interface ControlsProps {
  status: SessionStatus;
  onStart: () => void;
  onStop: () => void;
}

const StatusIndicator: React.FC<{ status: SessionStatus }> = ({ status }) => {
  let text = 'Ready to start';
  let color = 'text-slate-400';
  let dotColor = 'bg-slate-400';

  switch (status) {
    case 'connecting':
      text = 'Connecting...';
      color = 'text-yellow-400';
      dotColor = 'bg-yellow-400 animate-pulse';
      break;
    case 'listening':
      text = 'Listening...';
      color = 'text-green-400';
      dotColor = 'bg-green-400 animate-pulse';
      break;
    case 'speaking':
      text = 'Tutor is speaking...';
      color = 'text-cyan-400';
      dotColor = 'bg-cyan-400';
      break;
    case 'disconnected':
      text = 'Disconnected';
      color = 'text-slate-400';
      dotColor = 'bg-slate-400';
      break;
    case 'error':
      text = 'An error occurred';
      color = 'text-red-500';
      dotColor = 'bg-red-500';
      break;
  }

  return (
    <div className="flex items-center justify-center space-x-2">
      <div className={`w-2 h-2 rounded-full ${dotColor}`}></div>
      <span className={`text-sm font-medium ${color}`}>{text}</span>
    </div>
  );
};

const Controls: React.FC<ControlsProps> = ({ status, onStart, onStop }) => {
  const isSessionActive = status !== 'disconnected' && status !== 'error';

  return (
    <div className="flex flex-col items-center justify-center gap-4">
      <StatusIndicator status={status} />
      {isSessionActive ? (
        <button
          onClick={onStop}
          className="w-20 h-20 bg-red-600 rounded-full flex items-center justify-center text-white hover:bg-red-500 transition-all duration-300 shadow-lg shadow-red-500/30 focus:outline-none focus:ring-4 focus:ring-red-500/50"
          aria-label="Stop conversation"
        >
          <div className="w-8 h-8 bg-white rounded"></div>
        </button>
      ) : (
        <button
          onClick={onStart}
          className="w-20 h-20 bg-cyan-600 rounded-full flex items-center justify-center text-white hover:bg-cyan-500 transition-all duration-300 shadow-lg shadow-cyan-500/30 focus:outline-none focus:ring-4 focus:ring-cyan-500/50"
          aria-label="Start conversation"
        >
          <MicrophoneIcon className={`w-10 h-10 transition-transform`} />
        </button>
      )}
    </div>
  );
};

export default Controls;
