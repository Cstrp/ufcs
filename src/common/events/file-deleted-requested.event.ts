export class FileDeletedRequestedEvent {
  public constructor(
    public readonly storageId: string,
    public readonly chatId: bigint,
    public readonly messageIds: ReadonlyArray<number>,
  ) {}
}
