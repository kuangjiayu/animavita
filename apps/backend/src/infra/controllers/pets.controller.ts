import { CreateAdoptionRequest, UpdateAdoptionRequest } from '@animavita/types';
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtPayload } from '../../auth/strategies/accessToken.strategy';
import { User } from '../../decorators/user.decorator';
import { AccessTokenGuard } from '../../guards/accessToken.guard';
import { MemberGuard } from '../../guards/member.guard';
import PostPetForAdoption from '../../core/application/usecases/owner/post-pet-for-adoption/post-pet-for-adoption';
import FindNearestPets from '../../core/application/usecases/adopter/find-nearest-pets/find-nearest-pets';
import UpdatePostedPet from '../../core/application/usecases/owner/update-posted-pet/update-posted-pet';
import RemovePostedPet from '../../core/application/usecases/owner/remove-posted-pet/remove-posted-pet';
import GetMyPets from '../../core/application/usecases/owner/get-my-pets/get-my-pets';
import GetPet from '../../core/application/usecases/owner/get-pet/get-pet';
import RequestPetAdoption from '../../core/application/usecases/adopter/request-pet-adoption/request-pet-adoption';
import SetPetFavorite from '../../core/application/usecases/adopter/set-pet-favorite/set-pet-favorite';
import ListFavoritePets from '../../core/application/usecases/adopter/list-favorite-pets/list-favorite-pets';
import GetPetFavorite from '../../core/application/usecases/adopter/get-pet-favorite/get-pet-favorite';
import ListPetFollowUps from '../../core/application/usecases/common/list-pet-follow-ups/list-pet-follow-ups';

@Controller('api/v1/pets')
export class PetsController {
  constructor(
    private readonly postPetForAdoption: PostPetForAdoption,
    private readonly updatePostedPet: UpdatePostedPet,
    private readonly removePostedPet: RemovePostedPet,
    private readonly findNearestPets: FindNearestPets,
    private readonly getMyPets: GetMyPets,
    private readonly getPet: GetPet,
    private readonly requestPetAdoption: RequestPetAdoption,
    private readonly setPetFavorite: SetPetFavorite,
    private readonly listFavoritePets: ListFavoritePets,
    private readonly getPetFavorite: GetPetFavorite,
    private readonly listPetFollowUps: ListPetFollowUps,
  ) {}

  @Post()
  @UseGuards(MemberGuard)
  @UseGuards(AccessTokenGuard)
  async create(
    @Body() petData: CreateAdoptionRequest,
    @User() { sub: userId }: JwtPayload,
  ) {
    return this.postPetForAdoption.execute(petData, userId);
  }

  @Patch()
  @UseGuards(MemberGuard)
  @UseGuards(AccessTokenGuard)
  async update(
    @Body() petData: UpdateAdoptionRequest,
    @User() { sub: userId }: JwtPayload,
  ) {
    await this.updatePostedPet.execute({ id: petData.id, ...petData }, userId);
  }

  @UseGuards(MemberGuard)
  @UseGuards(AccessTokenGuard)
  @Delete(':id')
  async delete(
    @Param('id') petId: string,
    @User() { sub: userId }: JwtPayload,
  ) {
    return this.removePostedPet.execute({ id: petId }, userId);
  }

  @UseGuards(AccessTokenGuard)
  @Get('/my')
  async myPets(@User() { sub: userId }: JwtPayload) {
    return this.getMyPets.execute(userId);
  }

  @UseGuards(AccessTokenGuard)
  @Get('favorites')
  async favorites(@User() { sub: userId }: JwtPayload) {
    return this.listFavoritePets.execute(userId);
  }

  @UseGuards(AccessTokenGuard)
  @Get(':id/favorite')
  async favoriteState(
    @Param('id') id: string,
    @User() { sub: userId }: JwtPayload,
  ) {
    return this.getPetFavorite.execute(id, userId);
  }

  @Put(':id/favorite')
  @UseGuards(MemberGuard)
  @UseGuards(AccessTokenGuard)
  async favorite(@Param('id') id: string, @User() { sub: userId }: JwtPayload) {
    return this.setPetFavorite.execute({ petId: id, favorited: true }, userId);
  }

  @Delete(':id/favorite')
  @UseGuards(MemberGuard)
  @UseGuards(AccessTokenGuard)
  async unfavorite(
    @Param('id') id: string,
    @User() { sub: userId }: JwtPayload,
  ) {
    return this.setPetFavorite.execute({ petId: id, favorited: false }, userId);
  }

  @UseGuards(AccessTokenGuard)
  @Get('nearMe')
  async findNearMe(
    @User() { sub: userId }: JwtPayload,
    @Query()
    query: {
      radius: number;
      size?: string;
      maturity?: string;
      gender?: string;
      type?: string;
    },
  ) {
    return await this.findNearestPets.execute({
      radius: query.radius,
      adopterId: userId,
      size: query.size,
      maturity: query.maturity,
      gender: query.gender,
      type: query.type,
    });
  }

  @UseGuards(AccessTokenGuard)
  @Get(':id/follow-ups')
  async followUps(@Param('id') petId: string, @User() { sub }: JwtPayload) {
    return this.listPetFollowUps.execute(petId, sub);
  }

  @UseGuards(AccessTokenGuard)
  @Get(':id')
  async pet(@Param('id') petId: string) {
    return await this.getPet.execute(petId);
  }

  @Post(':petId/request')
  @UseGuards(MemberGuard)
  @UseGuards(AccessTokenGuard)
  async requestAdoption(
    @Param('petId') petId: string,
    @Body()
    body: {
      questionnaire?: {
        housing?: string;
        hasExperience?: boolean;
        dailyHours?: number;
        familyAgreed?: boolean;
        note?: string;
      };
    },
    @User() { sub: userId }: JwtPayload,
  ) {
    return await this.requestPetAdoption.execute(
      { petId, questionnaire: body?.questionnaire },
      userId,
    );
  }
}
