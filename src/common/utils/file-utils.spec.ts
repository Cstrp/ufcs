import { InvalidPathError } from '../exceptions/errors/invalid-path.error';
import { assertValidFilePath } from './assert-valid-file-path';
import { assertValidPath } from './assert-valid-path';
import { findAvailableFileName } from './find-available-file-name';

describe('path validation', () => {
  it('accepts nested relative paths', () => {
    expect(() => assertValidPath('docs/2026/report.txt')).not.toThrow();
    expect(() => assertValidFilePath('docs/report.txt')).not.toThrow();
  });

  it('rejects absolute, traversing and empty-segment paths', () => {
    expect(() => assertValidPath('/etc/passwd')).toThrow(InvalidPathError);
    expect(() => assertValidPath('docs/../secret')).toThrow(InvalidPathError);
    expect(() => assertValidPath('docs//report.txt')).toThrow(InvalidPathError);
    expect(() => assertValidPath('docs\\report.txt')).toThrow(InvalidPathError);
    expect(() => assertValidPath('docs/\u0000report.txt')).toThrow(InvalidPathError);
  });

  it('rejects folder paths for file operations', () => {
    expect(() => assertValidFilePath('docs/')).toThrow(InvalidPathError);
  });
});

describe('findAvailableFileName', () => {
  it('returns the original name when it is free', () => {
    expect(findAvailableFileName('docs/report', '.txt', [])).toBe('docs/report.txt');
  });

  it('returns the first free numbered name', () => {
    expect(
      findAvailableFileName('docs/report', '.txt', ['docs/report.txt', 'docs/report (1).txt', 'docs/report (3).txt']),
    ).toBe('docs/report (2).txt');
  });
});
