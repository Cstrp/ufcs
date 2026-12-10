export interface SplitFileName {
  pathWithoutExtension: string;
  extension: string;
}

export const splitFileName = (path: string): SplitFileName => {
  const slashIndex = path.lastIndexOf('/');
  const directory = slashIndex >= 0 ? path.slice(0, slashIndex + 1) : '';
  const fileName = path.slice(slashIndex + 1);
  const dotIndex = fileName.indexOf('.');

  if (dotIndex === -1) {
    return {
      pathWithoutExtension: `${directory}${fileName}`,
      extension: '',
    };
  }

  return {
    pathWithoutExtension: `${directory}${fileName.slice(0, dotIndex)}`,
    extension: fileName.slice(dotIndex),
  };
};
