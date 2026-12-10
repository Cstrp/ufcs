import { InvalidPathError } from '../exceptions/errors/invalid-path.error';
import { assertValidPath } from './assert-valid-path';

export const assertValidFilePath = (path: string): void => {
  assertValidPath(path);

  if (path.endsWith('/')) {
    throw new InvalidPathError();
  }
};
