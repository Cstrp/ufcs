export const buildFilePath = (parentPath: string, fileName: string): string => {
  const parent = parentPath.replace(/^\/+|\/+$/g, '');

  return parent ? `${parent}/${fileName}` : fileName;
};
