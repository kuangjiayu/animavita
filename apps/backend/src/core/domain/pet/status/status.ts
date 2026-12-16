import { InvalidParamError } from '../../errors';

export type PetStatusType = 'available' | 'adopted' | 'removed';

const validStatuses: PetStatusType[] = ['available', 'adopted', 'removed'];

export default class PetStatus {
  private constructor(private readonly value: PetStatusType) {}

  static create(value: string): PetStatus {
    if (!validStatuses.includes(value as PetStatusType)) {
      throw new InvalidParamError(
        `Invalid pet status: ${value}. Must be one of: ${validStatuses.join(
          ', ',
        )}`,
      );
    }

    return new PetStatus(value as PetStatusType);
  }

  static available(): PetStatus {
    return new PetStatus('available');
  }

  static adopted(): PetStatus {
    return new PetStatus('adopted');
  }

  static removed(): PetStatus {
    return new PetStatus('removed');
  }

  getValue(): PetStatusType {
    return this.value;
  }

  isAvailable(): boolean {
    return this.value === 'available';
  }

  isAdopted(): boolean {
    return this.value === 'adopted';
  }
}
