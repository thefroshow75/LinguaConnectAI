export interface ConversationTurn {
  speaker: 'user' | 'model' | 'system';
  text: string;
}

export interface LanguageOption {
  name: string;
  code: string;
}

export type SessionStatus = 'disconnected' | 'connecting' | 'listening' | 'speaking' | 'error';
