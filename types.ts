export type PersonaMode = 'sadhu' | 'fakir';

export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  image?: string; // For generated visions
  isVision?: boolean;
  timestamp: number;
}

export interface ChatSession {
  id: string;
  title: string;
  mode: PersonaMode;
  messages: Message[];
  timestamp: number;
}

export interface ChatState {
  messages: Message[];
  isLoading: boolean;
  error: string | null;
}