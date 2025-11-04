import React, { useRef, useEffect } from 'react';
import type { ConversationTurn } from '../types';

interface ConversationDisplayProps {
  conversation: ConversationTurn[];
}

const ConversationDisplay: React.FC<ConversationDisplayProps> = ({ conversation }) => {
  const endOfMessagesRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation]);

  const getBubbleClasses = (speaker: 'user' | 'model' | 'system') => {
    switch (speaker) {
      case 'user':
        return 'bg-blue-600 self-end rounded-l-xl rounded-t-xl';
      case 'model':
        return 'bg-slate-700 self-start rounded-r-xl rounded-t-xl';
      case 'system':
        return 'bg-red-800 self-center text-center text-xs w-full max-w-md';
      default:
        return 'bg-slate-600';
    }
  };
  
  const getSpeakerLabel = (speaker: 'user' | 'model' | 'system') => {
    switch(speaker) {
      case 'user': return 'You';
      case 'model': return 'Tutor';
      default: return null;
    }
  }

  return (
    <div className="flex-1 bg-slate-800/50 rounded-lg p-4 overflow-y-auto flex flex-col space-y-4">
      {conversation.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-slate-400">
          <p>Your conversation will appear here.</p>
        </div>
      ) : (
        conversation.map((turn, index) => (
          <div key={index} className={`flex flex-col max-w-xs md:max-w-md lg:max-w-2xl ${turn.speaker === 'user' ? 'self-end items-end' : 'self-start items-start'}`}>
            {turn.speaker !== 'system' && (
              <span className="text-xs text-slate-400 mb-1 px-2">
                {getSpeakerLabel(turn.speaker)}
              </span>
            )}
            <div
              className={`px-4 py-3 rounded-lg text-white shadow-md ${getBubbleClasses(turn.speaker)}`}
            >
              <p>{turn.text}</p>
            </div>
          </div>
        ))
      )}
      <div ref={endOfMessagesRef} />
    </div>
  );
};

export default ConversationDisplay;
