export class FileUploadRequestedEvent {
  public constructor(
    public readonly fileId: string,
    public readonly data: Buffer,
    public readonly fileName: string,
  ) {}
}
