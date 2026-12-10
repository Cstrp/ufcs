export interface TranslationCatalog {
  validation: {
    isEmail: string;
    isString: string;
    isInt: string;
    isUUID: string;
    isEnum: string;
    length: string;
    minLength: string;
    maxLength: string;
    whitelistValidation: string;
    isDefined: string;
    isNotEmpty: string;
  };
  errors: {
    invalidPath: string;
    invalidFolderName: string;
    invalidUuid: string;
    storageNameConflict: string;
    storageChatIdConflict: string;
    storageWorkerNameConflict: string;
    storageWorkerTokenConflict: string;
    storageWithoutWorkers: string;
    fileAlreadyExists: string;
    fileNotFound: string;
    storageNotFound: string;
    fileRequired: string;
    searchPathRequired: string;
    storageManagerUnavailable: string;
    fileDownloadFailed: string;
    telegramApi: string;
    telegramUploadResponseMissingDocument: string;
    telegramMetadataMissing: string;
    telegramRequestFailed: string;
    telegramRequestStatus: string;
    telegramRequestStatusWithDescription: string;
    internal: string;
    routeNotFound: string;
    tooManyRequests: string;
    fileTooLarge: string;
  };
  operations: {
    uploadChunk: string;
    getFileMetadata: string;
    downloadChunk: string;
  };
}
