import GetPet from './get-pet';
import PetRepository from '../../../repositories/pet.repository';
import UserRepository from '../../../repositories/user.repository';
import { Pet } from '../../../../domain/pet/pet';
import { NotFoundError } from '../../../../domain/errors';

describe('GetPet', () => {
  let petRepository: { getById: jest.Mock };
  let userRepository: { getById: jest.Mock };
  let useCase: GetPet;

  beforeEach(() => {
    petRepository = { getById: jest.fn() };
    userRepository = { getById: jest.fn().mockResolvedValue(null) };
    useCase = new GetPet(
      petRepository as unknown as PetRepository,
      userRepository as unknown as UserRepository,
    );
  });

  it('returns the pet when found', async () => {
    petRepository.getById.mockResolvedValue(
      Pet.create({
        id: 'pet-1',
        name: 'Max',
        breed: 'Golden Retriever',
        maturity: 'adult',
        type: 'dog',
        gender: 'male',
        size: 'big',
        observations: 'Friendly',
        photos: ['max.jpg'],
        ownerId: 'owner-1',
        location: { latitude: 1, longitude: 2 },
      }),
    );

    await expect(useCase.execute('pet-1')).resolves.toEqual({
      id: 'pet-1',
      ownerId: 'owner-1',
      name: 'Max',
      breed: 'Golden Retriever',
      maturity: 'adult',
      type: 'dog',
      gender: 'male',
      size: 'big',
      observations: 'Friendly',
      photos: ['max.jpg'],
      status: 'available',
      ownerName: '',
    });
  });

  it('throws NotFoundError when the pet does not exist', async () => {
    petRepository.getById.mockResolvedValue(null);

    await expect(useCase.execute('missing')).rejects.toThrow(NotFoundError);
  });
});
