export const getParentFolderPath = (path: string): string => {
  const withoutTrailingSlash = path.replace(/\/+$/g, '');
  const segments = withoutTrailingSlash.split('/');

  if (segments.length <= 1) {
    return '';
  }

  return `${segments.slice(0, -1).join('/')}/`;
};
