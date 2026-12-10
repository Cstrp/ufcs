import { InvalidPathError } from '../exceptions/errors/invalid-path.error';
import { containsControlCharacter } from './contains-control-character';

export const assertValidPath = (path: string): void => {
  if (typeof path !== 'string') {
    throw new InvalidPathError();
  }

  if (path.length === 0) {
    return;
  }

  if (path.startsWith('/') || path.includes('\\') || path.includes('//')) {
    throw new InvalidPathError();
  }

  const segments = path.split('/');
  if (segments.some((segment) => segment === '..' || segment === '.' || containsControlCharacter(segment))) {
    throw new InvalidPathError();
  }
};
