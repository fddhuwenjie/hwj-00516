import { Router, type Request, type Response } from 'express'
import db from '../db.js'

const router = Router()

function calculateSkillMatch(volSkills: string[], reqSkills: string[]): number {
  if (reqSkills.length === 0) return 0.5
  const matchCount = volSkills.filter(s => reqSkills.includes(s)).length
  return matchCount / reqSkills.length
}

function calculateTimeMatch(volTimes: string[], projectDate: string): number {
  const date = new Date(projectDate)
  const dayNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  const dayName = dayNames[date.getDay()]
  const hasMorning = volTimes.some(t => t.startsWith(dayName) && (t.includes('上午') || t.includes('全天')))
  const hasAfternoon = volTimes.some(t => t.startsWith(dayName) && (t.includes('下午') || t.includes('全天')))
  if (hasMorning && hasAfternoon) return 1
  if (hasMorning || hasAfternoon) return 0.5
  return 0.1
}

router.get('/project/:projectId', (req: Request, res: Response) => {
  const { status } = req.query
  let sql = `
    SELECT r.*, v.name, v.phone, v.skills, v.team, v.total_hours, v.star_level, v.available_time
    FROM registrations r
    JOIN volunteers v ON r.volunteer_id = v.id
    WHERE r.project_id = ?
  `
  const params: any[] = [req.params.projectId]

  if (status && status !== 'all') {
    sql += ' AND r.status = ?'
    params.push(status)
  }

  sql += ' ORDER BY r.skill_match_score DESC, r.created_at ASC'

  const registrations = db.prepare(sql).all(...params).map((r: any) => ({
    ...r,
    skills: JSON.parse(r.skills || '[]'),
    available_time: JSON.parse(r.available_time || '[]')
  }))

  res.json({ success: true, data: registrations })
})

router.get('/volunteer/:volunteerId', (req: Request, res: Response) => {
  const registrations = db.prepare(`
    SELECT r.*, p.name as project_name, p.service_type, p.location, p.date, p.start_time, p.end_time, p.status as project_status
    FROM registrations r
    JOIN projects p ON r.project_id = p.id
    WHERE r.volunteer_id = ?
    ORDER BY p.date DESC
  `).all(req.params.volunteerId)

  res.json({ success: true, data: registrations })
})

router.post('/ranked/:projectId', (req: Request, res: Response) => {
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.projectId) as any
  if (!project) {
    res.status(404).json({ success: false, error: '项目不存在' })
    return
  }

  const requiredSkills: string[] = JSON.parse(project.required_skills || '[]')

  const volunteers = db.prepare(`
    SELECT v.*, r.id as registration_id, r.status as registration_status
    FROM volunteers v
    LEFT JOIN registrations r ON v.id = r.volunteer_id AND r.project_id = ?
    WHERE v.status = 'approved'
  `).all(req.params.projectId).map((v: any) => {
    const volSkills: string[] = JSON.parse(v.skills || '[]')
    const volTimes: string[] = JSON.parse(v.available_time || '[]')
    const skillMatch = calculateSkillMatch(volSkills, requiredSkills)
    const timeMatch = calculateTimeMatch(volTimes, project.date)
    const totalScore = skillMatch * 0.7 + timeMatch * 0.3

    return {
      ...v,
      skills: volSkills,
      available_time: volTimes,
      skill_match_score: Math.round(skillMatch * 100) / 100,
      time_match_score: Math.round(timeMatch * 100) / 100,
      total_match_score: Math.round(totalScore * 100) / 100,
      is_registered: !!v.registration_id,
      registration_status: v.registration_status
    }
  }).sort((a: any, b: any) => b.total_match_score - a.total_match_score)

  res.json({ success: true, data: volunteers })
})

router.post('/', (req: Request, res: Response) => {
  const { volunteer_id, project_id } = req.body
  if (!volunteer_id || !project_id) {
    res.status(400).json({ success: false, error: '志愿者和项目ID必填' })
    return
  }

  const existing = db.prepare('SELECT * FROM registrations WHERE volunteer_id = ? AND project_id = ?').get(volunteer_id, project_id)
  if (existing) {
    res.status(400).json({ success: false, error: '已报名该项目' })
    return
  }

  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(project_id) as any
  if (!project) {
    res.status(404).json({ success: false, error: '项目不存在' })
    return
  }

  if (project.status !== 'recruiting') {
    res.status(400).json({ success: false, error: '该项目已停止报名' })
    return
  }

  const volunteer = db.prepare('SELECT * FROM volunteers WHERE id = ?').get(volunteer_id) as any
  if (!volunteer) {
    res.status(404).json({ success: false, error: '志愿者不存在' })
    return
  }

  const requiredSkills: string[] = JSON.parse(project.required_skills || '[]')
  const volSkills: string[] = JSON.parse(volunteer.skills || '[]')
  const matchScore = calculateSkillMatch(volSkills, requiredSkills)

  const result = db.prepare(`
    INSERT INTO registrations (volunteer_id, project_id, status, skill_match_score)
    VALUES (?, ?, 'pending', ?)
  `).run(volunteer_id, project_id, matchScore)

  res.json({ success: true, data: { id: result.lastInsertRowid } })
})

router.put('/:id/approve', (req: Request, res: Response) => {
  const result = db.prepare("UPDATE registrations SET status = 'approved' WHERE id = ?").run(req.params.id)
  if (result.changes === 0) {
    res.status(404).json({ success: false, error: '报名记录不存在' })
    return
  }
  res.json({ success: true, message: '已确认录用' })
})

router.put('/:id/reject', (req: Request, res: Response) => {
  const result = db.prepare("UPDATE registrations SET status = 'rejected' WHERE id = ?").run(req.params.id)
  if (result.changes === 0) {
    res.status(404).json({ success: false, error: '报名记录不存在' })
    return
  }
  res.json({ success: true, message: '已拒绝' })
})

router.put('/:id/waitlist', (req: Request, res: Response) => {
  const result = db.prepare("UPDATE registrations SET status = 'waitlist' WHERE id = ?").run(req.params.id)
  if (result.changes === 0) {
    res.status(404).json({ success: false, error: '报名记录不存在' })
    return
  }
  res.json({ success: true, message: '已加入候补' })
})

router.put('/:id/schedule', (req: Request, res: Response) => {
  const { group_name, position } = req.body
  const result = db.prepare(`
    UPDATE registrations SET group_name = ?, position = ?
    WHERE id = ?
  `).run(group_name || '', position || '', req.params.id)

  if (result.changes === 0) {
    res.status(404).json({ success: false, error: '报名记录不存在' })
    return
  }
  res.json({ success: true, message: '排班已更新' })
})

router.delete('/:id', (req: Request, res: Response) => {
  const result = db.prepare('DELETE FROM registrations WHERE id = ?').run(req.params.id)
  if (result.changes === 0) {
    res.status(404).json({ success: false, error: '报名记录不存在' })
    return
  }
  res.json({ success: true, message: '已取消报名' })
})

router.post('/project/:projectId/generate-roster', (req: Request, res: Response) => {
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.projectId) as any
  if (!project) {
    res.status(404).json({ success: false, error: '项目不存在' })
    return
  }

  const pendingRegs = db.prepare(`
    SELECT r.*, v.name, v.skills, v.available_time
    FROM registrations r
    JOIN volunteers v ON r.volunteer_id = v.id
    WHERE r.project_id = ? AND r.status = 'pending'
    ORDER BY r.skill_match_score DESC, r.created_at ASC
  `).all(req.params.projectId) as any[]

  const approvedCount = db.prepare(
    "SELECT COUNT(*) as count FROM registrations WHERE project_id = ? AND status = 'approved'"
  ).get(req.params.projectId) as any

  const remainingSlots = project.needed_count - approvedCount.count
  let approved = 0

  const updateStmt = db.prepare("UPDATE registrations SET status = 'approved' WHERE id = ?")

  for (const reg of pendingRegs) {
    if (approved < remainingSlots) {
      updateStmt.run(reg.id)
      approved++
    } else {
      db.prepare("UPDATE registrations SET status = 'waitlist' WHERE id = ?").run(reg.id)
    }
  }

  db.prepare("UPDATE projects SET status = 'closed' WHERE id = ?").run(req.params.projectId)

  res.json({ success: true, message: `已生成名单，录用 ${approved} 人` })
})

export default router
