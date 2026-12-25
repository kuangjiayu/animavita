import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import {
  closeInMongodConnection,
  TestMongoDataServicesModule,
} from '../../../../../../test/utils/in-memory-mongo';
import { userFactory } from '../../../../../../test/factories/user';
import { adoptionFactory } from '../../../../../../test/factories/adoption';
import { UserService } from '../../../../../user/user.service';
import AcceptAdoptionRequest from './accept-adoption-request';
import RequestPetAdoption from '../../adopter/request-pet-adoption/request-pet-adoption';
import CompleteSignUp from '../../common/complete-sign-up/complete-sign-up';
import PostPetForAdoption from '../post-pet-for-adoption/post-pet-for-adoption';
import AdoptionRequestRepository, {
  ADOPTION_REQUEST_REPOSITORY,
} from '../../../repositories/adoption-request.repository';
import PetRepository, {
  PET_REPOSITORY,
} from '../../../repositories/pet.repository';
import CreateFollowUps from '../../common/create-follow-ups/create-follow-ups';
import { FOLLOW_UP_REPOSITORY } from '../../../repositories/follow-up.repository';

describe('AcceptAdoptionRequest', () => {
  let app: INestApplication;
  let acceptAdoptionRequest: AcceptAdoptionRequest;
  let requestPetAdoption: RequestPetAdoption;
  let completeSignUp: CompleteSignUp;
  let postPetForAdoption: PostPetForAdoption;
  let userService: UserService;
  let adoptionRequestRepository: AdoptionRequestRepository;
  let petRepository: PetRepository;

  beforeEach(async () => {
    const fixture: TestingModule = await Test.createTestingModule({
      imports: [TestMongoDataServicesModule],
      providers: [
        UserService,
        AcceptAdoptionRequest,
        RequestPetAdoption,
        PostPetForAdoption,
        CompleteSignUp,
        CreateFollowUps,
        {
          provide: FOLLOW_UP_REPOSITORY,
          useValue: {
            storeMany: jest.fn().mockResolvedValue(undefined),
            listByAdopter: jest.fn().mockResolvedValue([]),
            listByPet: jest.fn().mockResolvedValue([]),
            getById: jest.fn(),
            store: jest.fn(),
          },
        },
      ],
    }).compile();

    app = fixture.createNestApplication();
    userService = fixture.get<UserService>(UserService);
    acceptAdoptionRequest = fixture.get<AcceptAdoptionRequest>(
      AcceptAdoptionRequest,
    );
    requestPetAdoption = fixture.get<RequestPetAdoption>(RequestPetAdoption);
    completeSignUp = fixture.get<CompleteSignUp>(CompleteSignUp);
    postPetForAdoption = fixture.get<PostPetForAdoption>(PostPetForAdoption);
    adoptionRequestRepository = fixture.get<AdoptionRequestRepository>(
      ADOPTION_REQUEST_REPOSITORY,
    );
    petRepository = fixture.get<PetRepository>(PET_REPOSITORY);

    await app.init();
  });

  afterEach(async () => {
    await app.close();
    await closeInMongodConnection();
  });

  const createOwner = async () => {
    const { id: ownerId } = await userService.create(userFactory.build());
    await completeSignUp.execute(ownerId, { role: 'owner' });
    return ownerId;
  };

  const createAdopter = async () => {
    const { id: adopterId } = await userService.create(userFactory.build());
    await completeSignUp.execute(adopterId, { role: 'adopter' });
    return adopterId;
  };

  const createOwnerWithPet = async () => {
    const ownerId = await createOwner();
    const { id: petId } = await postPetForAdoption.execute(
      adoptionFactory.build({ photos: ['https://example.com/pet.jpg'] }),
      ownerId,
    );
    return { ownerId, petId };
  };

  const createPendingRequest = async () => {
    const { ownerId, petId } = await createOwnerWithPet();
    const adopterId = await createAdopter();
    const { id: requestId } = await requestPetAdoption.execute(
      { petId },
      adopterId,
    );
    return { ownerId, petId, adopterId, requestId };
  };

  describe('when the user is not found', () => {
    it('throws an error', async () => {
      await expect(
        acceptAdoptionRequest.execute(
          { requestId: 'request-123' },
          'invalid-id',
        ),
      ).rejects.toThrow('User not found');
    });
  });

  describe('when the user is not an owner', () => {
    it('throws an error', async () => {
      const adopterId = await createAdopter();
      const { requestId } = await createPendingRequest();

      await expect(
        acceptAdoptionRequest.execute({ requestId }, adopterId),
      ).rejects.toThrow('User is not authorized to accept adoption requests');
    });
  });

  describe('when the request does not exist', () => {
    it('throws an error', async () => {
      const ownerId = await createOwner();

      await expect(
        acceptAdoptionRequest.execute(
          { requestId: '507f1f77bcf86cd799439011' },
          ownerId,
        ),
      ).rejects.toThrow('Adoption request not found');
    });
  });

  describe('when the owner does not own the pet', () => {
    it('throws an error and leaves the request pending', async () => {
      const { requestId } = await createPendingRequest();
      const otherOwnerId = await createOwner();

      await expect(
        acceptAdoptionRequest.execute({ requestId }, otherOwnerId),
      ).rejects.toThrow(
        "You're not authorized to accept requests for this pet",
      );

      const untouched = await adoptionRequestRepository.getById(requestId);
      expect(untouched.status).toBe('pending');
    });
  });

  describe('when the request is already resolved', () => {
    it('is a conflict on the second accept', async () => {
      const { ownerId, requestId } = await createPendingRequest();

      await acceptAdoptionRequest.execute({ requestId }, ownerId);

      await expect(
        acceptAdoptionRequest.execute({ requestId }, ownerId),
      ).rejects.toThrow('This adoption request is already accepted');
    });
  });

  describe('when the request is valid', () => {
    it('accepts it and marks the pet as adopted', async () => {
      const { ownerId, petId, requestId } = await createPendingRequest();

      await acceptAdoptionRequest.execute({ requestId }, ownerId);

      const accepted = await adoptionRequestRepository.getById(requestId);
      expect(accepted.status).toBe('accepted');
      expect(accepted.denialReason).toBeNull();

      const pet = await petRepository.getById(petId);
      expect(pet.status).toBe('adopted');
    });

    it('cascade-denies the other pending requests with pet_adopted', async () => {
      const { ownerId, petId } = await createOwnerWithPet();

      const firstAdopterId = await createAdopter();
      const { id: firstRequestId } = await requestPetAdoption.execute(
        { petId },
        firstAdopterId,
      );

      const secondAdopterId = await createAdopter();
      const { id: secondRequestId } = await requestPetAdoption.execute(
        { petId },
        secondAdopterId,
      );

      await acceptAdoptionRequest.execute(
        { requestId: firstRequestId },
        ownerId,
      );

      const denied = await adoptionRequestRepository.getById(secondRequestId);
      expect(denied.status).toBe('denied');
      expect(denied.denialReason).toBe('pet_adopted');
    });
  });
});
