import { IsDateString, IsIn, IsOptional } from 'class-validator';

export const UPDATABLE_STATUSES = ['APPROVED', 'REJECTED', 'RETURNED'] as const;
export type UpdatableStatus = (typeof UPDATABLE_STATUSES)[number];

export class UpdateBorrowRequestDto {
  @IsIn(UPDATABLE_STATUSES)
  status: UpdatableStatus;

  // Optional, only used with APPROVED: overrides the default loan period.
  @IsOptional()
  @IsDateString()
  dueDate?: string;

  // Optional, only used with RETURNED: when the book came back (defaults to now).
  @IsOptional()
  @IsDateString()
  returnedAt?: string;
}
