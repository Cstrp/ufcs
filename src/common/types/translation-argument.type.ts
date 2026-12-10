export interface NestedTranslation {
  translationKey: string;
  translationArgs?: Record<string, TranslationArgument>;
}

export type TranslationArgument = string | number | NestedTranslation;
