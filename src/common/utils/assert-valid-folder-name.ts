import { InvalidFolderNameError } from '../exceptions/errors/invalid-folder-name.error';
import { containsControlCharacter } from './contains-control-character';

export const assertValidFolderName = (folderName: string): void => {
  if (
    typeof folderName !== 'string' ||
    folderName.length === 0 ||
    folderName === '.' ||
    folderName === '..' ||
    folderName.includes('/') ||
    folderName.includes('\\') ||
    containsControlCharacter(folderName)
  ) {
    throw new InvalidFolderNameError();
  }
};
