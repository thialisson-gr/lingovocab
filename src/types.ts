/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface TranslationBlock {
  bloco: string;
  traducao: string;
}

export interface ReinforcementExample {
  frase: string;
  traducao: string;
}

export interface Sentence {
  id: string;
  texto_original: string;
  idioma_detectado: string; // 'Japonês', 'Inglês', 'Francês', etc.
  texto_com_furigana: string; // contains HTML <ruby> tags if Japanese, otherwise clean
  nivel_complexidade: 'Iniciante' | 'Intermediário' | 'Avançado';
  traducao_contextual: string;
  blocos_traducao: TranslationBlock[];
  explicacao_gramatical: string;
  exemplos_reforco: ReinforcementExample[];
  criado_em: string; // ISO string
}

export type GameMode = 'syntax' | 'memory' | 'cloze' | 'flashcard';

export interface MemoryCard {
  id: string;
  content: string; // could be original block or translation
  type: 'original' | 'translation';
  matchValue: string; // the shared block key or translation key to check equality
  isFlipped: boolean;
  isMatched: boolean;
}

export interface ClozeItem {
  promptWithBlank: string; // E.g., "Il faut que nous [ ____ ] attention."
  correctOption: string; // E.g., "fassions"
  options: string[]; // 4 multiple choice options
  sourceSentence: Sentence;
  sourceExample: ReinforcementExample;
}
