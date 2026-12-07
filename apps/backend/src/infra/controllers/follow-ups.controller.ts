import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtPayload } from '../../auth/strategies/accessToken.strategy';
import { User } from '../../decorators/user.decorator';
import { AccessTokenGuard } from '../../guards/accessToken.guard';
import ListMyFollowUps from '../../core/application/usecases/adopter/list-my-follow-ups/list-my-follow-ups';
import SubmitFollowUp from '../../core/application/usecases/adopter/submit-follow-up/submit-follow-up';

@Controller('api/v1/follow-ups')
@UseGuards(AccessTokenGuard)
export class FollowUpsController {
  constructor(
    private readonly listMyFollowUps: ListMyFollowUps,
    private readonly submitFollowUp: SubmitFollowUp,
  ) {}

  @Get('my')
  async mine(@User() { sub }: JwtPayload) {
    return this.listMyFollowUps.execute(sub);
  }

  @Post(':id/submit')
  async submit(
    @Param('id') id: string,
    @Body() body: { note?: string; photos?: string[] },
    @User() { sub }: JwtPayload,
  ) {
    return this.submitFollowUp.execute(
      { id, note: body.note, photos: body.photos },
      sub,
    );
  }
}
