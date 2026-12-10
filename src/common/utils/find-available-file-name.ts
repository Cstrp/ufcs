import { escapeRegExp } from './escape-reg-exp';

export const findAvailableFileName = (
  pathWithoutExtension: string,
  extension: string,
  existingPaths: ReadonlyArray<string>,
): string => {
  const basePath = `${pathWithoutExtension}${extension}`;
  const existing = new Set(existingPaths);

  if (!existing.has(basePath)) {
    return basePath;
  }

  const numberedPathPattern = new RegExp(
    `^${escapeRegExp(pathWithoutExtension)} \\((\\d+)\\)${escapeRegExp(extension)}$`,
  );
  const usedNumbers = new Set<number>();

  for (const path of existing) {
    const match = numberedPathPattern.exec(path);
    if (match) {
      usedNumbers.add(Number(match[1]));
    }
  }

  let candidateNumber = 1;
  while (usedNumbers.has(candidateNumber)) {
    candidateNumber += 1;
  }

  return `${pathWithoutExtension} (${candidateNumber})${extension}`;
};
