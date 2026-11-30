import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BorrowStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';
import { calculateFine } from './fine-calculator';

const DEFAULT_LOAN_DAYS = 14;
const DEFAULT_FINE_PER_DAY = 10;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Which status changes are allowed. Anything else is rejected.
const ALLOWED_TRANSITIONS: Record<BorrowStatus, BorrowStatus[]> = {
  PENDING: [BorrowStatus.APPROVED, BorrowStatus.REJECTED],
  APPROVED: [BorrowStatus.RETURNED],
  REJECTED: [],
  RETURNED: [],
};

const withDetails = {
  book: { select: { id: true, title: true, author: true } },
  user: { select: { id: true, name: true, email: true } },
} satisfies Prisma.BorrowRequestInclude;

function numberFromEnv(name: string, fallback: number): number {
  const parsed = Number(process.env[name]);
  return process.env[name] !== undefined && Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

@Injectable()
export class BorrowRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  /** A patron asks to borrow the books on their reading list. One request is created per book. */
  async create(userId: number, dto: CreateBorrowRequestDto) {
    const bookIds = [...new Set(dto.bookIds)];

    const books = await this.prisma.book.findMany({ where: { id: { in: bookIds } } });
    const missing = bookIds.filter((id) => !books.some((b) => b.id === id));
    if (missing.length > 0) {
      throw new BadRequestException(`Book(s) not found: ${missing.join(', ')}`);
    }

    // A patron cannot have two open requests for the same book.
    const open = await this.prisma.borrowRequest.findMany({
      where: {
        userId,
        bookId: { in: bookIds },
        status: { in: [BorrowStatus.PENDING, BorrowStatus.APPROVED] },
      },
      include: { book: { select: { title: true } } },
    });
    if (open.length > 0) {
      const titles = open.map((r) => `"${r.book.title}"`).join(', ');
      throw new ConflictException(`You already have an open request for ${titles}`);
    }

    return this.prisma.$transaction(
      bookIds.map((bookId) =>
        this.prisma.borrowRequest.create({ data: { userId, bookId }, include: withDetails }),
      ),
    );
  }

  /** Librarian view: every request, optionally filtered by status. */
  findAll(status?: BorrowStatus) {
    return this.prisma.borrowRequest.findMany({
      where: status ? { status } : undefined,
      include: withDetails,
      orderBy: { requestedAt: 'desc' },
    });
  }

  /** A patron's own requests. */
  findMine(userId: number) {
    return this.prisma.borrowRequest.findMany({
      where: { userId },
      include: withDetails,
      orderBy: { requestedAt: 'desc' },
    });
  }

  /** Librarian updates a request. Returning a book late computes the fine automatically. */
  async updateStatus(id: number, dto: UpdateBorrowRequestDto) {
    const request = await this.prisma.borrowRequest.findUnique({ where: { id } });
    if (!request) {
      throw new NotFoundException(`Borrow request ${id} not found`);
    }

    const target = dto.status as BorrowStatus;
    if (!ALLOWED_TRANSITIONS[request.status].includes(target)) {
      throw new BadRequestException(`A ${request.status} request cannot become ${target}`);
    }

    const now = new Date();
    const data: Prisma.BorrowRequestUpdateManyMutationInput = { status: target };

    if (target === BorrowStatus.APPROVED) {
      const book = await this.prisma.book.findUniqueOrThrow({ where: { id: request.bookId } });
      const onLoan = await this.prisma.borrowRequest.count({
        where: { bookId: request.bookId, status: BorrowStatus.APPROVED },
      });
      if (onLoan >= book.totalCopies) {
        throw new ConflictException(`No copies of "${book.title}" are available right now`);
      }

      const dueDate = dto.dueDate
        ? new Date(dto.dueDate)
        : new Date(now.getTime() + numberFromEnv('LOAN_PERIOD_DAYS', DEFAULT_LOAN_DAYS) * MS_PER_DAY);
      if (dueDate.getTime() <= now.getTime()) {
        throw new BadRequestException('dueDate must be in the future');
      }
      data.approvedAt = now;
      data.dueDate = dueDate;
    }

    if (target === BorrowStatus.RETURNED) {
      const returnedAt = dto.returnedAt ? new Date(dto.returnedAt) : now;
      if (request.approvedAt && returnedAt.getTime() < request.approvedAt.getTime()) {
        throw new BadRequestException('returnedAt cannot be before the request was approved');
      }
      data.returnedAt = returnedAt;
      // An approved request always has a dueDate, so the fallback only guards bad data.
      data.fineAmount = calculateFine(
        request.dueDate ?? returnedAt,
        returnedAt,
        numberFromEnv('FINE_RATE_PER_DAY', DEFAULT_FINE_PER_DAY),
      );
    }

    // Only update if nobody changed the status in the meantime.
    const result = await this.prisma.borrowRequest.updateMany({
      where: { id, status: request.status },
      data,
    });
    if (result.count === 0) {
      throw new ConflictException('This request was changed by someone else. Reload and try again.');
    }

    return this.prisma.borrowRequest.findUniqueOrThrow({ where: { id }, include: withDetails });
  }
}
