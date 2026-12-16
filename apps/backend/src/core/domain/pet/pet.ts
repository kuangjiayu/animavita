import PetSize, { PetSizeType } from './size/size';
import PetGender, { PetGenderType } from './gender/gender';
import PetType, { PetTypeType } from './type/type';
import Location from '../location/location';
import PetMaturity, { PetMaturityType } from './maturity/maturity';
import PetStatus, { PetStatusType } from './status/status';
import { ConflictError } from '../errors';

interface Attributes {
  id?: string;
  name: string;
  breed: string;
  maturity: string;
  type: string;
  gender: string;
  size: string;
  observations: string;
  photos: string[];
  ownerId: string;
  status?: string;
  location: {
    latitude: number;
    longitude: number;
  };
}

type UpdatableAttributes = Partial<
  Omit<Attributes, 'id' | 'ownerId' | 'location'>
>;

export class Pet {
  readonly id: string;
  private _name: string;
  private _breed: string;
  private _observations: string;
  private _photos: string[];
  readonly ownerId: string;
  private _maturity: PetMaturity;
  private _type: PetType;
  private _gender: PetGender;
  private _size: PetSize;
  private _status: PetStatus;
  readonly location: Location;

  private constructor(attributes: Attributes) {
    this.id = attributes.id;
    this.name = attributes.name;
    this.breed = attributes.breed;
    this.observations = attributes.observations || '';
    this.photos = attributes.photos || [];
    this.ownerId = attributes.ownerId;
    this.maturity = attributes.maturity;
    this.type = attributes.type;
    this.gender = attributes.gender;
    this.size = attributes.size;
    this._status = attributes.status
      ? PetStatus.create(attributes.status)
      : PetStatus.available();
    this.location = new Location(
      attributes.location.longitude,
      attributes.location.latitude,
    );
  }

  private set name(aName: string) {
    this._name = aName;
  }

  get name() {
    return this._name;
  }

  private set breed(aBreed: string) {
    this._breed = aBreed;
  }

  get breed() {
    return this._breed;
  }

  private set observations(observations: string) {
    this._observations = observations;
  }

  get observations() {
    return this._observations;
  }

  private set photos(photos: string[]) {
    this._photos = photos;
  }

  get photos() {
    return this._photos;
  }

  private set maturity(anMaturity: string) {
    this._maturity = new PetMaturity(anMaturity);
  }

  get maturity(): PetMaturityType {
    return this._maturity.getValue();
  }

  private set type(aType: string) {
    this._type = new PetType(aType);
  }

  get type(): PetTypeType {
    return this._type.getValue();
  }

  private set gender(aGender: string) {
    this._gender = new PetGender(aGender);
  }

  get gender(): PetGenderType {
    return this._gender.getValue();
  }

  private set size(aSize: string) {
    this._size = new PetSize(aSize);
  }

  get size(): PetSizeType {
    return this._size.getValue();
  }

  update({
    name,
    breed,
    maturity,
    gender,
    size,
    type,
    observations,
    photos,
  }: UpdatableAttributes) {
    if (name) this.name = name;
    if (breed) this.breed = breed;
    if (maturity) this.maturity = maturity;
    if (gender) this.gender = gender;
    if (size) this.size = size;
    if (type) this.type = type;
    if (observations) this.observations = observations;
    if (photos) this.photos = photos;
  }

  get status(): PetStatusType {
    return this._status.getValue();
  }

  /** 有申请被接受：available → adopted（ADR-0002） */
  markAdopted() {
    if (!this._status.isAvailable()) {
      throw new ConflictError(`Pet is ${this.status} and cannot be adopted`);
    }

    this._status = PetStatus.adopted();
  }

  /** Owner 撤下发布：软删除，已有申请仍能解析（ADR-0003 / ADR-0007） */
  markRemoved() {
    if (this._status.isAdopted()) {
      throw new ConflictError('An adopted pet cannot be removed');
    }

    this._status = PetStatus.removed();
  }

  static create(attributes: Attributes) {
    return new Pet(attributes);
  }
}
