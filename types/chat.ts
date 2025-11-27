export type Role = 'user' | 'assistant' | 'system';

export type Message = {
  id: string;
  role: Role;
  content: string;
  createdAt: number;
  audioUrl?: string;
};

export type ProviderKey = 'ollama' | 'lm-studio';

export type ProviderConfig = {
  provider: ProviderKey;
  model: string;
  temperature: number;
  top_p: number;
  min_p: number;
  max_tokens: number | null;
  baseUrl: string;
  enableSearch: boolean;
  enableAutomation: boolean;
};

export type Tool = {
  id: string;
  name: string;
  description: string;
  endpoint: string;
  method: 'GET' | 'POST';
  authToken?: string;
};

export type ChatRequest = {
  messages: Array<{ role: Role; content: string }>;
  config: ProviderConfig;
  tools: Tool[];
};
