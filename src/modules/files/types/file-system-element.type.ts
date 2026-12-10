import { ApiProperty } from '@nestjs/swagger';

export class FileSystemElement {
  @ApiProperty({ example: 'docs/reports/q3.pdf', description: 'Full path inside the storage' })
  public path: string;

  @ApiProperty({ example: 'q3.pdf', description: 'Element name' })
  public name: string;

  @ApiProperty({ example: 1_048_576, description: 'Element size in bytes; folders are 0' })
  public size: number;

  @ApiProperty({ example: true, description: 'Whether the element is a file (false for folders)' })
  public is_file: boolean;
}
