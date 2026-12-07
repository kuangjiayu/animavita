import { EntityError } from '../../errors';

export type HousingType = 'own' | 'rent' | 'family';

const HOUSING: HousingType[] = ['own', 'rent', 'family'];

export type QuestionnaireAttributes = {
  housing?: string;
  hasExperience?: boolean;
  dailyHours?: number;
  familyAgreed?: boolean;
  note?: string;
};

/**
 * 领养问卷：送养人决定前要看的几个关键信息。
 * 领养失败最常见的三个原因是「租房不能养」「家人不同意」「没人陪伴」，
 * 所以这三项必须问。
 */
export default class AdoptionQuestionnaire {
  private readonly housingValue: HousingType;
  private readonly experience: boolean;
  private readonly hours: number;
  private readonly agreed: boolean;
  private readonly noteText: string;

  constructor(attributes: QuestionnaireAttributes) {
    const housing = (attributes.housing ?? '').trim();

    if (!HOUSING.includes(housing as HousingType)) {
      throw new EntityError(
        `Invalid housing. Allowed values are ${HOUSING.join(',')}`,
      );
    }

    const hours = Number(attributes.dailyHours);

    if (!Number.isFinite(hours) || hours < 0 || hours > 24) {
      throw new EntityError('Daily hours must be between 0 and 24');
    }

    const note = (attributes.note ?? '').trim();

    if (note.length > 200) {
      throw new EntityError('Questionnaire note cannot exceed 200 characters');
    }

    this.housingValue = housing as HousingType;
    this.experience = Boolean(attributes.hasExperience);
    this.hours = hours;
    this.agreed = Boolean(attributes.familyAgreed);
    this.noteText = note;
  }

  get housing(): HousingType {
    return this.housingValue;
  }

  get hasExperience(): boolean {
    return this.experience;
  }

  get dailyHours(): number {
    return this.hours;
  }

  get familyAgreed(): boolean {
    return this.agreed;
  }

  get note(): string {
    return this.noteText;
  }

  toJSON() {
    return {
      housing: this.housingValue,
      hasExperience: this.experience,
      dailyHours: this.hours,
      familyAgreed: this.agreed,
      note: this.noteText,
    };
  }
}
