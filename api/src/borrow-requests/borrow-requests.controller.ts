import {
  Body,
  Controller,
  Get,
  Param,
  ParseEnumPipe,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { BorrowStatus, Role } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { BorrowRequestsService } from './borrow-requests.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';

interface AuthenticatedRequest {
  user: { id: number; email: string; role: Role };
}

@Controller('borrow-requests')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BorrowRequestsController {
  constructor(private readonly borrowRequestsService: BorrowRequestsService) {}

  // Any logged-in user: borrow the books on the reading list
  @Post()
  create(@Req() req: AuthenticatedRequest, @Body() dto: CreateBorrowRequestDto) {
    return this.borrowRequestsService.create(req.user.id, dto);
  }

  // Any logged-in user: see their own requests
  @Get('mine')
  findMine(@Req() req: AuthenticatedRequest) {
    return this.borrowRequestsService.findMine(req.user.id);
  }

  // LIBRARIAN: list every request, e.g. GET /borrow-requests?status=PENDING
  @Get()
  @Roles(Role.LIBRARIAN)
  findAll(@Query('status', new ParseEnumPipe(BorrowStatus, { optional: true })) status?: BorrowStatus) {
    return this.borrowRequestsService.findAll(status);
  }

  // LIBRARIAN: approve, reject or mark returned (fine is calculated on a late return)
  @Patch(':id')
  @Roles(Role.LIBRARIAN)
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateBorrowRequestDto) {
    return this.borrowRequestsService.updateStatus(id, dto);
  }
}
