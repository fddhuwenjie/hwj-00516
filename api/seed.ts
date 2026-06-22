import db from './db.js'

const skillList = ['陪护', '手语', '急救', '教学', '维修', '驾驶', '翻译', '烹饪', '摄影', '文案', '策划', '心理咨询', '环保知识', '手工', '音乐', '绘画']
const timeSlots = ['周一上午', '周一下午', '周二上午', '周二下午', '周三上午', '周三下午', '周四上午', '周四下午', '周五上午', '周五下午', '周六上午', '周六下午', '周日上午', '周日下午']
const teams = ['爱心社', '志愿者联盟', '阳光团队', '星火志愿队', '彩虹服务队', '绿叶环保队', '晨曦支教队', '暖阳助老队']
const serviceTypes = ['助老', '助残', '环保', '支教', '社区服务', '应急']

const firstNames = ['张', '李', '王', '刘', '陈', '杨', '黄', '赵', '周', '吴', '徐', '孙', '胡', '朱', '高', '林', '何', '郭', '马', '罗']
const lastNames = ['伟', '芳', '娜', '敏', '静', '丽', '强', '磊', '军', '洋', '勇', '艳', '杰', '涛', '明', '超', '秀英', '霞', '平', '刚', '桂英', '文', '华', '玲', '辉', '鑫', '斌', '波', '宇', '浩']

function randomPick<T>(arr: T[], count: number): T[] {
  const shuffled = [...arr].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, count)
}

function randomPhone(): string {
  const prefixes = ['138', '139', '137', '136', '135', '150', '151', '152', '158', '159', '188', '189', '186']
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)]
  let suffix = ''
  for (let i = 0; i < 8; i++) {
    suffix += Math.floor(Math.random() * 10)
  }
  return prefix + suffix
}

function randomName(): string {
  const first = firstNames[Math.floor(Math.random() * firstNames.length)]
  const last = lastNames[Math.floor(Math.random() * lastNames.length)]
  return first + last
}

function generateVolunteers() {
  const insert = db.prepare(`
    INSERT INTO volunteers (name, phone, skills, available_time, team, total_hours, star_level, emergency_contact, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  const volunteers = []
  const usedPhones = new Set<string>()

  while (volunteers.length < 50) {
    const phone = randomPhone()
    if (usedPhones.has(phone)) continue
    usedPhones.add(phone)

    const skillCount = 2 + Math.floor(Math.random() * 4)
    const timeCount = 3 + Math.floor(Math.random() * 5)
    const totalHours = Math.floor(Math.random() * 500) + 10
    const starLevel = totalHours >= 400 ? 5 : totalHours >= 250 ? 4 : totalHours >= 150 ? 3 : totalHours >= 50 ? 2 : 1
    const status = Math.random() > 0.1 ? 'approved' : (Math.random() > 0.5 ? 'pending' : 'rejected')

    const vol = {
      name: randomName() + (volunteers.length < 10 ? '' : ''),
      phone,
      skills: JSON.stringify(randomPick(skillList, skillCount)),
      available_time: JSON.stringify(randomPick(timeSlots, timeCount)),
      team: teams[Math.floor(Math.random() * teams.length)],
      total_hours: totalHours,
      star_level: starLevel,
      emergency_contact: randomPhone(),
      status
    }
    volunteers.push(vol)
  }

  const tx = db.transaction((vols: typeof volunteers) => {
    for (const v of vols) {
      insert.run(v.name, v.phone, v.skills, v.available_time, v.team, v.total_hours, v.star_level, v.emergency_contact, v.status)
    }
  })

  tx(volunteers)
  console.log(`已插入 ${volunteers.length} 名志愿者数据`)
}

function generateTeams() {
  const insert = db.prepare('INSERT OR IGNORE INTO teams (name, description) VALUES (?, ?)')
  const teamDescs = [
    '专注于助老服务的志愿团队',
    '综合性志愿者服务组织',
    '以青年志愿者为主的团队',
    '社区基层志愿服务队',
    '多元化服务志愿团队',
    '专注环保公益的团队',
    '专注支教服务的团队',
    '专注助老服务的团队'
  ]
  teams.forEach((t, i) => insert.run(t, teamDescs[i]))
  console.log('已插入团队数据')
}

function generateProjects() {
  const projectTemplates = [
    { name: '夕阳红关爱老人活动', type: '助老', desc: '走进敬老院，为老人提供陪伴、健康检查、文艺表演等服务' },
    { name: '助残日爱心陪伴活动', type: '助残', desc: '陪伴残障朋友开展户外活动，帮助他们融入社会' },
    { name: '城市河流清洁行动', type: '环保', desc: '组织志愿者清理河道垃圾，宣传环保理念' },
    { name: '乡村小学支教计划', type: '支教', desc: '为偏远乡村小学提供语文、数学、英语等学科辅导' },
    { name: '社区便民服务日', type: '社区服务', desc: '进社区提供免费理发、维修、法律咨询等便民服务' },
    { name: '应急救援技能培训', type: '应急', desc: '开展急救、消防、逃生等应急技能培训和演练' },
    { name: '独居老人探访计划', type: '助老', desc: '定期探访社区独居老人，提供生活帮助和精神慰藉' },
    { name: '特殊儿童艺术疗愈', type: '助残', desc: '通过绘画、音乐等艺术形式帮助特殊儿童成长' },
    { name: '植树造林公益活动', type: '环保', desc: '组织志愿者参与植树造林，共建绿色家园' },
    { name: '暑期学业辅导营', type: '支教', desc: '为留守儿童提供暑期学业辅导和兴趣培养' },
    { name: '社区垃圾分类宣传', type: '社区服务', desc: '进社区宣传垃圾分类知识，协助居民正确分类' },
    { name: '防灾减灾科普宣传', type: '应急', desc: '开展防灾减灾知识宣传和应急演练活动' },
  ]

  const locations = ['阳光敬老院', '市残疾人康复中心', '滨江公园河道', '希望小学', '幸福社区', '市民广场', '安康敬老院', '特殊教育学校', '西山森林公园', '星光小学', '和平社区', '文化广场']

  const insert = db.prepare(`
    INSERT INTO projects (name, service_type, location, date, start_time, end_time, needed_count, required_skills, manager_id, description, registration_deadline, status, sign_in_code)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  const today = new Date()
  const projects = []

  for (let i = 0; i < 12; i++) {
    const template = projectTemplates[i]
    const daysOffset = Math.floor(Math.random() * 60) - 20
    const date = new Date(today)
    date.setDate(date.getDate() + daysOffset)
    const dateStr = date.toISOString().split('T')[0]

    const deadline = new Date(date)
    deadline.setDate(deadline.getDate() - 3)
    const deadlineStr = deadline.toISOString().split('T')[0]

    const startHour = 8 + Math.floor(Math.random() * 4)
    const endHour = startHour + 4 + Math.floor(Math.random() * 4)

    const neededCount = 10 + Math.floor(Math.random() * 20)
    const skillCount = 2 + Math.floor(Math.random() * 3)

    let status = 'recruiting'
    if (daysOffset < -1) status = 'completed'
    else if (daysOffset === 0 || daysOffset === 1) status = 'ongoing'
    else if (daysOffset > 0 && deadline < today) status = 'closed'

    const signInCode = status === 'ongoing' || status === 'completed' ? String(100000 + Math.floor(Math.random() * 900000)) : null

    projects.push({
      name: template.name,
      service_type: template.type,
      location: locations[i],
      date: dateStr,
      start_time: `${startHour.toString().padStart(2, '0')}:00`,
      end_time: `${endHour.toString().padStart(2, '0')}:00`,
      needed_count: neededCount,
      required_skills: JSON.stringify(randomPick(skillList, skillCount)),
      manager_id: 1 + Math.floor(Math.random() * 5),
      description: template.desc,
      registration_deadline: deadlineStr,
      status,
      sign_in_code: signInCode
    })
  }

  const tx = db.transaction((projs: typeof projects) => {
    for (const p of projs) {
      insert.run(p.name, p.service_type, p.location, p.date, p.start_time, p.end_time, p.needed_count, p.required_skills, p.manager_id, p.description, p.registration_deadline, p.status, p.sign_in_code)
    }
  })

  tx(projects)
  console.log('已插入项目数据')
}

function generateRegistrationsAndSignIns() {
  const volunteers = db.prepare('SELECT id, skills, available_time FROM volunteers WHERE status = ?').all('approved') as any[]
  const projects = db.prepare('SELECT id, date, start_time, end_time, needed_count, required_skills, status FROM projects').all() as any[]

  const insertReg = db.prepare(`
    INSERT INTO registrations (volunteer_id, project_id, status, skill_match_score, group_name, position)
    VALUES (?, ?, ?, ?, ?, ?)
  `)

  const insertSignIn = db.prepare(`
    INSERT INTO sign_ins (volunteer_id, project_id, sign_in_time, sign_out_time, actual_hours, is_late, is_early_leave, remark, manager_remark)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  const positions = ['领队', '队员', '记录员', '摄影师', '后勤', '安全员']
  const groups = ['第一组', '第二组', '第三组', '第四组', '机动组']

  for (const project of projects) {
    const requiredSkills: string[] = JSON.parse(project.required_skills || '[]')
    const numReg = Math.floor(project.needed_count * (0.5 + Math.random() * 0.8))
    const selectedVols = randomPick(volunteers, Math.min(numReg, volunteers.length))

    let approvedCount = 0

    for (let i = 0; i < selectedVols.length; i++) {
      const vol = selectedVols[i]
      const volSkills: string[] = JSON.parse(vol.skills || '[]')
      const matchCount = volSkills.filter(s => requiredSkills.includes(s)).length
      const matchScore = requiredSkills.length > 0 ? matchCount / requiredSkills.length : 0.5

      let regStatus = 'pending'
      if (project.status === 'completed' || project.status === 'ongoing') {
        regStatus = approvedCount < project.needed_count ? 'approved' : 'rejected'
        if (regStatus === 'approved') approvedCount++
      } else if (project.status === 'closed') {
        regStatus = approvedCount < project.needed_count ? 'approved' : 'waitlist'
        if (regStatus === 'approved') approvedCount++
      }

      const groupName = regStatus === 'approved' ? groups[i % groups.length] : ''
      const position = regStatus === 'approved' ? positions[i % positions.length] : ''

      const regInfo = insertReg.run(vol.id, project.id, regStatus, matchScore, groupName, position)

      if (regStatus === 'approved' && (project.status === 'completed' || project.status === 'ongoing')) {
        const signInDate = project.date
        const projectStart = new Date(`${signInDate}T${project.start_time}:00`)
        const projectEnd = new Date(`${signInDate}T${project.end_time}:00`)

        const lateChance = Math.random()
        const earlyChance = Math.random()
        const isLate = lateChance < 0.2
        const isEarly = earlyChance < 0.15

        let signInTime = new Date(projectStart)
        if (isLate) {
          signInTime.setMinutes(signInTime.getMinutes() + 10 + Math.floor(Math.random() * 40))
        } else {
          signInTime.setMinutes(signInTime.getMinutes() - Math.floor(Math.random() * 15))
        }

        let signOutTime = new Date(projectEnd)
        if (isEarly) {
          signOutTime.setMinutes(signOutTime.getMinutes() - 20 - Math.floor(Math.random() * 60))
        } else {
          signOutTime.setMinutes(signOutTime.getMinutes() + Math.floor(Math.random() * 15))
        }

        const actualHours = Math.round((signOutTime.getTime() - signInTime.getTime()) / 3600000 * 10) / 10

        const remark = isLate ? '迟到' + (isEarly ? '、早退' : '') : (isEarly ? '早退' : '')
        const managerRemark = isLate ? '因交通拥堵迟到，已谅解' : (isEarly ? '因家中有事提前离开' : '')

        insertSignIn.run(
          vol.id,
          project.id,
          signInTime.toISOString().replace('T', ' ').substring(0, 19),
          signOutTime.toISOString().replace('T', ' ').substring(0, 19),
          actualHours,
          isLate ? 1 : 0,
          isEarly ? 1 : 0,
          remark,
          managerRemark
        )
      }
    }
  }

  console.log('已插入报名和签到数据')
}

export function seedData() {
  const volCount = db.prepare('SELECT COUNT(*) as count FROM volunteers').get() as any
  if (volCount.count > 0) {
    console.log('数据库已有数据，跳过种子数据生成')
    return
  }

  generateTeams()
  generateVolunteers()
  generateProjects()
  generateRegistrationsAndSignIns()
  console.log('种子数据生成完成')
}
