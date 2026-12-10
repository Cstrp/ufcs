import { InvalidPathError } from '../exceptions/errors/invalid-path.error';
import { containsControlCharacter } from './contains-control-character';

export const sanitizeFileName = (fileName: string): string => {
  const normalized = fileName.replace(/\\/g, '/');
  const baseName = normalized.split('/').pop() ?? '';

  if (!baseName || baseName === '.' || baseName === '..' || containsControlCharacter(baseName)) {
    throw new InvalidPathError();
  }

  return baseName;
};
