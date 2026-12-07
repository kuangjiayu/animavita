import { Module } from '@nestjs/common';
import { FollowUpModule } from './follow-up.module';
import { PetsController } from '../infra/controllers/pets.controller';
import { AdoptionRequestsController } from '../infra/controllers/adoption-requests.controller';
import { UserModule } from './user.module';
import PostPetForAdoption from '../core/application/usecases/owner/post-pet-for-adoption/post-pet-for-adoption';
import FindNearestPets from '../core/application/usecases/adopter/find-nearest-pets/find-nearest-pets';
import UpdatePostedPet from '../core/application/usecases/owner/update-posted-pet/update-posted-pet';
import RemovePostedPet from '../core/application/usecases/owner/remove-posted-pet/remove-posted-pet';
import GetMyPets from '../core/application/usecases/owner/get-my-pets/get-my-pets';
import GetPet from '../core/application/usecases/owner/get-pet/get-pet';
import RequestPetAdoption from '../core/application/usecases/adopter/request-pet-adoption/request-pet-adoption';
import GetMyAdoptionRequests from '../core/application/usecases/common/get-my-adoption-requests/get-my-adoption-requests';
import CancelAdoptionRequest from '../core/application/usecases/adopter/cancel-adoption-request/cancel-adoption-request';
import DenyAdoptionRequest from '../core/application/usecases/owner/deny-adoption-request/deny-adoption-request';
import AcceptAdoptionRequest from '../core/application/usecases/owner/accept-adoption-request/accept-adoption-request';
import SetPetFavorite from '../core/application/usecases/adopter/set-pet-favorite/set-pet-favorite';
import ListFavoritePets from '../core/application/usecases/adopter/list-favorite-pets/list-favorite-pets';
import GetPetFavorite from '../core/application/usecases/adopter/get-pet-favorite/get-pet-favorite';
import GetAdoptionRequestDetail from '../core/application/usecases/common/get-adoption-request-detail/get-adoption-request-detail';
import { MongooseModule } from '@nestjs/mongoose';
import {
  MongoPetFavorite,
  PetFavoriteSchema,
} from '../infra/mongo/schemas/pet-favorite.schema';
import MongoPetFavoriteRepository from '../infra/repositories/mongo-pet-favorite.repository';
import { PET_FAVORITE_REPOSITORY } from '../core/application/repositories/pet-favorite.repository';

@Module({
  imports: [
    UserModule,
    FollowUpModule,
    MongooseModule.forFeature([
      { name: MongoPetFavorite.name, schema: PetFavoriteSchema },
    ]),
  ],
  controllers: [PetsController, AdoptionRequestsController],
  providers: [
    PostPetForAdoption,
    UpdatePostedPet,
    RemovePostedPet,
    FindNearestPets,
    GetMyPets,
    GetPet,
    RequestPetAdoption,
    GetMyAdoptionRequests,
    DenyAdoptionRequest,
    AcceptAdoptionRequest,
    CancelAdoptionRequest,
    SetPetFavorite,
    ListFavoritePets,
    GetPetFavorite,
    GetAdoptionRequestDetail,
    { provide: PET_FAVORITE_REPOSITORY, useClass: MongoPetFavoriteRepository },
  ],
})
export class PetModule {}
