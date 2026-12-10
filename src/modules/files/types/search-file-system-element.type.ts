import { ApiProperty } from '@nestjs/swagger';

export class SearchFileSystemElement {
  @ApiProperty({ example: 'docs/reports/q3.pdf', description: 'Full path inside the storage' })
  public path: string;

  @ApiProperty({ example: true, description: 'Whether the element is a file (false for folders)' })
  public is_file: boolean;
}
