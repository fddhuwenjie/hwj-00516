export const SERVICE_TYPES = [
  { value: '助老', label: '助老', color: 'bg-orange-100 text-orange-700' },
  { value: '助残', label: '助残', color: 'bg-blue-100 text-blue-700' },
  { value: '环保', label: '环保', color: 'bg-green-100 text-green-700' },
  { value: '支教', label: '支教', color: 'bg-purple-100 text-purple-700' },
  { value: '社区服务', label: '社区服务', color: 'bg-yellow-100 text-yellow-700' },
  { value: '应急', label: '应急', color: 'bg-red-100 text-red-700' },
]

export const PROJECT_STATUS = [
  { value: 'recruiting', label: '招募中', color: 'bg-green-100 text-green-700' },
  { value: 'closed', label: '报名截止', color: 'bg-yellow-100 text-yellow-700' },
  { value: 'ongoing', label: '进行中', color: 'bg-blue-100 text-blue-700' },
  { value: 'completed', label: '已完成', color: 'bg-gray-100 text-gray-700' },
  { value: 'cancelled', label: '已取消', color: 'bg-red-100 text-red-700' },
]

export const VOLUNTEER_STATUS = [
  { value: 'pending', label: '待审核', color: 'bg-yellow-100 text-yellow-700' },
  { value: 'approved', label: '已通过', color: 'bg-green-100 text-green-700' },
  { value: 'rejected', label: '已拒绝', color: 'bg-red-100 text-red-700' },
]

export const REGISTRATION_STATUS = [
  { value: 'pending', label: '待审核', color: 'bg-yellow-100 text-yellow-700' },
  { value: 'approved', label: '已录用', color: 'bg-green-100 text-green-700' },
  { value: 'rejected', label: '未录用', color: 'bg-red-100 text-red-700' },
  { value: 'waitlist', label: '候补', color: 'bg-blue-100 text-blue-700' },
]

export const SKILL_OPTIONS = [
  '陪护', '手语', '急救', '教学', '维修', '驾驶',
  '翻译', '烹饪', '摄影', '文案', '策划', '心理咨询',
  '环保知识', '手工', '音乐', '绘画'
]

export const TIME_SLOT_OPTIONS = [
  '周一上午', '周一下午',
  '周二上午', '周二下午',
  '周三上午', '周三下午',
  '周四上午', '周四下午',
  '周五上午', '周五下午',
  '周六上午', '周六下午',
  '周日上午', '周日下午'
]

export const TEAM_OPTIONS = [
  '爱心社', '志愿者联盟', '阳光团队', '星火志愿队',
  '彩虹服务队', '绿叶环保队', '晨曦支教队', '暖阳助老队'
]

export function getStatusColor(status: string, type: 'project' | 'volunteer' | 'registration' = 'project') {
  const list = type === 'project' ? PROJECT_STATUS : type === 'volunteer' ? VOLUNTEER_STATUS : REGISTRATION_STATUS
  const item = list.find(s => s.value === status)
  return item?.color || 'bg-gray-100 text-gray-700'
}

export function getStatusLabel(status: string, type: 'project' | 'volunteer' | 'registration' = 'project') {
  const list = type === 'project' ? PROJECT_STATUS : type === 'volunteer' ? VOLUNTEER_STATUS : REGISTRATION_STATUS
  const item = list.find(s => s.value === status)
  return item?.label || status
}

export function getServiceTypeColor(type: string) {
  const item = SERVICE_TYPES.find(s => s.value === type)
  return item?.color || 'bg-gray-100 text-gray-700'
}

export function renderStars(level: number) {
  return '★'.repeat(level) + '☆'.repeat(5 - level)
}
