import { Router, type Request, type Response } from 'express'
import db from '../db.js'

const router = Router()

const starThresholds = [0, 50, 150, 250, 400]

function calculateStarLevel(hours: number): number {
  for (let i = starThresholds.length - 1; i >= 0; i--) {
    if (hours >= starThresholds[i]) return i + 1
  }
  return 1
}

function updateVolunteerHours(volunteerId: number) {
  const total = db.prepare(`
    SELECT COALESCE(SUM(actual_hours), 0) as total
    FROM sign_ins
    WHERE volunteer_id = ?
  `).get(volunteerId) as any

  const totalHours = total.total
  const starLevel = calculateStarLevel(totalHours)

  db.prepare('UPDATE volunteers SET total_hours = ?, star_level = ? WHERE id = ?').run(totalHours, starLevel, volunteerId)
}

router.get('/project/:projectId', (req: Request, res: Response) => {
  const signIns = db.prepare(`
    SELECT s.*, v.name, v.phone, v.team, r.group_name, r.position
    FROM sign_ins s
    JOIN volunteers v ON s.volunteer_id = v.id
    LEFT JOIN registrations r ON s.volunteer_id = r.volunteer_id AND s.project_id = r.project_id
    WHERE s.project_id = ?
    ORDER BY s.sign_in_time ASC
  `).all(req.params.projectId)

  res.json({ success: true, data: signIns })
})

router.get('/volunteer/:volunteerId', (req: Request, res: Response) => {
  const { page = 1, pageSize = 20 } = req.query

  const countSql = 'SELECT COUNT(*) as total FROM sign_ins WHERE volunteer_id = ?'
  const total = (db.prepare(countSql).get(req.params.volunteerId) as any).total

  const offset = (Number(page) - 1) * Number(pageSize)
  const signIns = db.prepare(`
    SELECT s.*, p.name as project_name, p.service_type, p.location
    FROM sign_ins s
    JOIN projects p ON s.project_id = p.id
    WHERE s.volunteer_id = ?
    ORDER BY s.sign_in_time DESC
    LIMIT ? OFFSET ?
  `).all(req.params.volunteerId, Number(pageSize), offset)

  res.json({ success: true, data: signIns, total })
})

router.post('/sign-in', (req: Request, res: Response) => {
  const { volunteer_id, project_id, sign_in_code } = req.body

  if (!volunteer_id || !project_id || !sign_in_code) {
    res.status(400).json({ success: false, error: '请提供志愿者ID、项目ID和签到码' })
    return
  }

  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(project_id) as any
  if (!project) {
    res.status(404).json({ success: false, error: '项目不存在' })
    return
  }

  if (project.sign_in_code !== sign_in_code) {
    res.status(400).json({ success: false, error: '签到码错误' })
    return
  }

  const registration = db.prepare(
    "SELECT * FROM registrations WHERE volunteer_id = ? AND project_id = ? AND status = 'approved'"
  ).get(volunteer_id, project_id) as any

  if (!registration) {
    res.status(400).json({ success: false, error: '您未被该项目录用' })
    return
  }

  const existingSignIn = db.prepare(
    'SELECT * FROM sign_ins WHERE volunteer_id = ? AND project_id = ?'
  ).get(volunteer_id, project_id) as any

  if (existingSignIn && existingSignIn.sign_in_time) {
    res.status(400).json({ success: false, error: '今日已签到' })
    return
  }

  const now = new Date().toISOString().replace('T', ' ').substring(0, 19)
  const projectStart = new Date(`${project.date}T${project.start_time}:00`)
  const signInTime = new Date()

  const isLate = signInTime > projectStart

  if (existingSignIn) {
    db.prepare('UPDATE sign_ins SET sign_in_time = ?, is_late = ? WHERE id = ?').run(now, isLate ? 1 : 0, existingSignIn.id)
    res.json({ success: true, data: { id: existingSignIn.id, sign_in_time: now, is_late: isLate } })
  } else {
    const result = db.prepare(`
      INSERT INTO sign_ins (volunteer_id, project_id, sign_in_time, is_late)
      VALUES (?, ?, ?, ?)
    `).run(volunteer_id, project_id, now, isLate ? 1 : 0)
    res.json({ success: true, data: { id: result.lastInsertRowid, sign_in_time: now, is_late: isLate } })
  }
})

router.post('/sign-out', (req: Request, res: Response) => {
  const { volunteer_id, project_id, remark } = req.body

  if (!volunteer_id || !project_id) {
    res.status(400).json({ success: false, error: '请提供志愿者ID和项目ID' })
    return
  }

  const signIn = db.prepare(
    'SELECT * FROM sign_ins WHERE volunteer_id = ? AND project_id = ? AND sign_in_time IS NOT NULL'
  ).get(volunteer_id, project_id) as any

  if (!signIn) {
    res.status(400).json({ success: false, error: '未找到签到记录' })
    return
  }

  if (signIn.sign_out_time) {
    res.status(400).json({ success: false, error: '今日已签退' })
    return
  }

  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(project_id) as any
  const now = new Date().toISOString().replace('T', ' ').substring(0, 19)
  const signInTime = new Date(signIn.sign_in_time)
  const signOutTime = new Date()
  const projectEnd = new Date(`${project.date}T${project.end_time}:00`)

  const actualHours = Math.round((signOutTime.getTime() - signInTime.getTime()) / 3600000 * 10) / 10
  const isEarly = signOutTime < projectEnd

  db.prepare(`
    UPDATE sign_ins SET
      sign_out_time = ?,
      actual_hours = ?,
      is_early_leave = ?,
      remark = ?
    WHERE id = ?
  `).run(now, actualHours, isEarly ? 1 : 0, remark || '', signIn.id)

  updateVolunteerHours(volunteer_id)

  res.json({ success: true, data: { id: signIn.id, sign_out_time: now, actual_hours: actualHours, is_early_leave: isEarly } })
})

router.put('/:id', (req: Request, res: Response) => {
  const { sign_in_time, sign_out_time, actual_hours, manager_remark } = req.body

  const signIn = db.prepare('SELECT * FROM sign_ins WHERE id = ?').get(req.params.id) as any
  if (!signIn) {
    res.status(404).json({ success: false, error: '签到记录不存在' })
    return
  }

  let calculatedHours = actual_hours
  if (sign_in_time && sign_out_time && actual_hours === undefined) {
    const start = new Date(sign_in_time)
    const end = new Date(sign_out_time)
    calculatedHours = Math.round((end.getTime() - start.getTime()) / 3600000 * 10) / 10
  }

  db.prepare(`
    UPDATE sign_ins SET
      sign_in_time = COALESCE(?, sign_in_time),
      sign_out_time = COALESCE(?, sign_out_time),
      actual_hours = COALESCE(?, actual_hours),
      manager_remark = COALESCE(?, manager_remark)
    WHERE id = ?
  `).run(
    sign_in_time || null,
    sign_out_time || null,
    calculatedHours !== undefined ? calculatedHours : null,
    manager_remark !== undefined ? manager_remark : null,
    req.params.id
  )

  updateVolunteerHours(signIn.volunteer_id)

  res.json({ success: true, message: '更新成功' })
})

router.delete('/:id', (req: Request, res: Response) => {
  const signIn = db.prepare('SELECT * FROM sign_ins WHERE id = ?').get(req.params.id) as any
  if (!signIn) {
    res.status(404).json({ success: false, error: '签到记录不存在' })
    return
  }

  db.prepare('DELETE FROM sign_ins WHERE id = ?').run(req.params.id)
  updateVolunteerHours(signIn.volunteer_id)

  res.json({ success: true, message: '删除成功' })
})

export default router
