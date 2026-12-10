export const sanitizeDownloadFileName = (fileName: string): string => {
  return fileName.replace(/[\r\n"\\]/g, '_');
};
