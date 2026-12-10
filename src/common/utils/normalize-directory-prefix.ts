export const normalizeDirectoryPrefix = (path: string): string => {
  return path.replace(/^\/+|\/+$/g, '');
};
