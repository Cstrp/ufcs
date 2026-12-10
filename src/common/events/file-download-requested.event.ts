export class FileDownloadRequestedEvent {
  public constructor(
    public readonly fileId: string,
    public readonly storageId: string,
  ) {}
}
