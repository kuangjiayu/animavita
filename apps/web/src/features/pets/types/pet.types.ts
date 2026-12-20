export type Pet = {
  id: string
  name: string
  breed: string
  type: string
  size: string
  maturity: string
  photos: string[]
  status: 'available' | 'adopted' | 'removed'
  /** 仅管理端列表会带：送养人名字，普通列表不返回 */
  ownerName?: string
}

export type PetDetail = Pet & {
  ownerId: string
  ownerName: string
  gender: string
  observations: string
}

export type PetFilters = {
  type: string
  gender: string
  size: string
  maturity: string
}

export type CreatePetInput = {
  name: string
  breed: string
  type: 'dog' | 'cat' | 'other'
  gender: 'male' | 'female'
  maturity: 'puppy' | 'young' | 'adult' | 'senior'
  size: 'small' | 'medium' | 'big'
  observations: string
  photos: string[]
}

export type AdoptionQuestionnaire = {
  housing: 'own' | 'rent' | 'family'
  hasExperience: boolean
  dailyHours: number
  familyAgreed: boolean
  note: string
}

export type FavoriteState = {
  favorited: boolean
}
