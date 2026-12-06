/**
 * 后端返回的是枚举值（dog / male / young …），界面上统一显示中文。
 * 集中在这里，避免每个页面各写一份映射导致文案不一致。
 */
const labels: Record<string, string> = {
  // 物种
  dog: '狗',
  cat: '猫',
  other: '其他',
  // 性别
  male: '公',
  female: '母',
  // 年龄段
  puppy: '幼年',
  young: '青年',
  adult: '成年',
  senior: '老年',
  // 体型
  small: '小型',
  medium: '中型',
  big: '大型',
  // 宠物状态
  available: '待领养',
  adopted: '已领养',
  removed: '已下架',
  // 申请状态
  pending: '待处理',
  accepted: '已同意',
  denied: '已拒绝',
  cancelled: '已取消',
}

export function label(value?: string | null): string {
  if (!value) return '—'
  return labels[value] ?? value
}

/** 常见品种的中文名；不在表里的原样返回（用户自己填的品种不应被改写） */
const breeds: Record<string, string> = {
  'golden retriever': '金毛寻回犬',
  'shih tzu': '西施犬',
  'border collie': '边境牧羊犬',
  beagle: '比格犬',
  poodle: '贵宾犬',
  tabby: '狸花猫',
  'british shorthair': '英国短毛猫',
  'american shorthair': '美国短毛猫',
  ragdoll: '布偶猫',
  siamese: '暹罗猫',
  husky: '哈士奇',
  'siberian husky': '哈士奇',
  corgi: '柯基',
  'welsh corgi': '柯基',
  labrador: '拉布拉多',
  'labrador retriever': '拉布拉多',
  samoyed: '萨摩耶',
  'german shepherd': '德国牧羊犬',
  'shetland sheepdog': '喜乐蒂',
  'jack russell': '杰克罗素梗',
  mix: '混血',
  'mixed breed': '混血',
}

export function breedLabel(value?: string | null): string {
  if (!value) return '—'

  const normalized = value.trim().toLowerCase()

  return breeds[normalized] ?? value
}
