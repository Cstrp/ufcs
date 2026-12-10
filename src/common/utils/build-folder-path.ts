export const buildFolderPath = (parentPath: string, folderName: string): string => {
  const parent = parentPath.replace(/^\/+|\/+$/g, '');

  return parent ? `${parent}/${folderName}/` : `${folderName}/`;
};
