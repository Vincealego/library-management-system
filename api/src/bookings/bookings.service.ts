import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, Prisma, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';

const MAX_BOOKING_HOURS = 8;
const GRACE_MS = 60 * 1000; // allow a booking that starts "now" despite small clock drift

const withDetails = {
  space: { select: { id: true, name: true, capacity: true } },
  user: { select: { id: true, name: true, email: true } },
} satisfies Prisma.BookingInclude;

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateBookingDto) {
    const startTime = new Date(dto.startTime);
    const endTime = new Date(dto.endTime);

    if (endTime.getTime() <= startTime.getTime()) {
      throw new BadRequestException('endTime must be after startTime');
    }
    if (startTime.getTime() < Date.now() - GRACE_MS) {
      throw new BadRequestException('startTime cannot be in the past');
    }
    if (endTime.getTime() - startTime.getTime() > MAX_BOOKING_HOURS * 60 * 60 * 1000) {
      throw new BadRequestException(`A booking can last at most ${MAX_BOOKING_HOURS} hours`);
    }

    const space = await this.prisma.space.findUnique({ where: { id: dto.spaceId } });
    if (!space) {
      throw new NotFoundException(`Space ${dto.spaceId} not found`);
    }

    try {
      // The check and the insert run in one serializable transaction, so two people
      // booking the same slot at the same moment cannot both succeed.
      return await this.prisma.$transaction(
        async (tx) => {
          // Conflict check: an existing confirmed booking overlaps when it starts before
          // the new one ends AND ends after the new one starts. Back-to-back is allowed.
          const conflict = await tx.booking.findFirst({
            where: {
              spaceId: dto.spaceId,
              status: BookingStatus.CONFIRMED,
              startTime: { lt: endTime },
              endTime: { gt: startTime },
            },
          });
          if (conflict) {
            throw new ConflictException(
              `${space.name} is already booked from ${conflict.startTime.toISOString()} to ${conflict.endTime.toISOString()}`,
            );
          }

          return tx.booking.create({
            data: { spaceId: dto.spaceId, userId, startTime, endTime },
            include: withDetails,
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      // P2034: the database aborted one of two simultaneous transactions
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
        throw new ConflictException('That slot was just booked by someone else. Please pick another time.');
      }
      throw error;
    }
  }

  /** Librarian view: all bookings, newest start first. */
  findAll() {
    return this.prisma.booking.findMany({ include: withDetails, orderBy: { startTime: 'desc' } });
  }

  findMine(userId: number) {
    return this.prisma.booking.findMany({
      where: { userId },
      include: withDetails,
      orderBy: { startTime: 'desc' },
    });
  }

  /** The owner or a librarian can cancel a booking. */
  async cancel(id: number, user: { id: number; role: Role }) {
    const booking = await this.prisma.booking.findUnique({ where: { id } });
    if (!booking) {
      throw new NotFoundException(`Booking ${id} not found`);
    }
    if (booking.userId !== user.id && user.role !== Role.LIBRARIAN) {
      throw new ForbiddenException('You can only cancel your own bookings');
    }
    if (booking.status === BookingStatus.CANCELLED) {
      throw new BadRequestException('This booking is already cancelled');
    }
    return this.prisma.booking.update({
      where: { id },
      data: { status: BookingStatus.CANCELLED },
      include: withDetails,
    });
  }
}
