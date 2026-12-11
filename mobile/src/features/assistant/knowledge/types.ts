/** Who a help topic is for. `everyone` topics are shown whether signed in or not. */
export type KnowledgeAudience = 'everyone' | 'patient' | 'doctor' | 'signedOut';

export const KNOWLEDGE_AUDIENCES: readonly KnowledgeAudience[] = ['everyone', 'patient', 'doctor', 'signedOut'];

/** One curated help topic, written from the real app (screen names, button labels, steps). */
export type KnowledgeEntry = {
  id: string;
  audience: KnowledgeAudience;
  /** Shown as a topic chip. */
  title: string;
  /** Main words. */
  keywords: string[];
  /** Other ways people say it, incl. common Singlish. */
  synonyms: string[];
  /** 3–6 example questions. */
  examples: string[];
  /** Short, step-by-step, uses the real labels from the app. */
  answer: string;
  /** Buttons that open an existing screen. `route` must be listed in `APP_ROUTES`. */
  actions?: { label: string; route: string; params?: Record<string, string> }[];
  /** Related entry ids. */
  related?: string[];
};
