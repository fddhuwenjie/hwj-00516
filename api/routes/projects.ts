import { Router, type Request, type Response } from 'express'
import db from '../db.js'

const router = Router()

function generateSignInCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000))
}

router.get('/', (req: Request, res: Response) => {
  const { service_type, status, keyword, page = 1, pageSize = 20 } = req.query
  let sql = 'SELECT p.*, v.name as manager_name FROM projects p LEFT JOIN volunteers v ON p.manager_id = v.id WHERE 1=1'
  const params: any[] = []

  if (service_type && service_type !== 'all') {
    sql += ' AND p.service_type = ?'
    params.push(service_type)
  }
  if (status && status !== 'all') {
    sql += ' AND p.status = ?'
    params.push(status)
  }
  if (keyword) {
    sql += ' AND (p.name LIKE ? OR p.location LIKE ?)'
    params.push(`%${keyword}%`, `%${keyword}%`)
  }

  const countSql = sql.replace('SELECT p.*, v.name as manager_name', 'SELECT COUNT(*) as total')
  const total = (db.prepare(countSql).get(...params) as any).total

  const offset = (Number(page) - 1) * Number(pageSize)
  sql += ' ORDER BY p.date DESC LIMIT ? OFFSET ?'
  params.push(Number(pageSize), offset)

  const projects = db.prepare(sql).all(...params).map((p: any) => ({
    ...p,
    required_skills: JSON.parse(p.required_skills || '[]')
  }))

  res.json({ success: true, data: projects, total })
})

router.get('/:id', (req: Request, res: Response) => {
  const project = db.prepare(`
    SELECT p.*, v.name as manager_name
    FROM projects p LEFT JOIN volunteers v ON p.manager_id = v.id
    WHERE p.id = ?
  `).get(req.params.id) as any

  if (!project) {
    res.status(404).json({ success: false, error: '项目不存在' })
    return
  }
  project.required_skills = JSON.parse(project.required_skills || '[]')
  res.json({ success: true, data: project })
})

router.post('/', (req: Request, res: Response) => {
  const {
    name, service_type, location, date, start_time, end_time,
    needed_count, required_skills, manager_id, description, registration_deadline
  } = req.body

  if (!name || !service_type || !location || !date || !start_time || !end_time || !needed_count || !registration_deadline) {
    res.status(400).json({ success: false, error: '请填写必填项' })
    return
  }

  const signInCode = generateSignInCode()

  try {
    const result = db.prepare(`
      INSERT INTO projects (name, service_type, location, date, start_time, end_time, needed_count, required_skills, manager_id, description, registration_deadline, sign_in_code)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      name, service_type, location, date, start_time, end_time, needed_count,
      JSON.stringify(required_skills || []),
      manager_id || null,
      description || '',
      registration_deadline,
      signInCode
    )
    res.json({ success: true, data: { id: result.lastInsertRowid, sign_in_code: signInCode } })
  } catch (e: any) {
    res.status(400).json({ success: false, error: e.message })
  }
})

router.put('/:id', (req: Request, res: Response) => {
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id) as any
  if (!project) {
    res.status(404).json({ success: false, error: '项目不存在' })
    return
  }

  const {
    name, service_type, location, date, start_time, end_time,
    needed_count, required_skills, manager_id, description, registration_deadline, status
  } = req.body

  db.prepare(`
    UPDATE projects SET
      name = COALESCE(?, name),
      service_type = COALESCE(?, service_type),
      location = COALESCE(?, location),
      date = COALESCE(?, date),
      start_time = COALESCE(?, start_time),
      end_time = COALESCE(?, end_time),
      needed_count = COALESCE(?, needed_count),
      required_skills = COALESCE(?, required_skills),
      manager_id = COALESCE(?, manager_id),
      description = COALESCE(?, description),
      registration_deadline = COALESCE(?, registration_deadline),
      status = COALESCE(?, status)
    WHERE id = ?
  `).run(
    name || null,
    service_type || null,
    location || null,
    date || null,
    start_time || null,
    end_time || null,
    needed_count || null,
    required_skills !== undefined ? JSON.stringify(required_skills) : null,
    manager_id !== undefined ? manager_id : null,
    description !== undefined ? description : null,
    registration_deadline || null,
    status || null,
    req.params.id
  )

  res.json({ success: true, message: '更新成功' })
})

router.delete('/:id', (req: Request, res: Response) => {
  const result = db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id)
  if (result.changes === 0) {
    res.status(404).json({ success: false, error: '项目不存在' })
    return
  }
  res.json({ success: true, message: '删除成功' })
})

router.post('/:id/refresh-code', (req: Request, res: Response) => {
  const newCode = generateSignInCode()
  const result = db.prepare('UPDATE projects SET sign_in_code = ? WHERE id = ?').run(newCode, req.params.id)
  if (result.changes === 0) {
    res.status(404).json({ success: false, error: '项目不存在' })
    return
  }
  res.json({ success: true, data: { sign_in_code: newCode } })
})

router.get('/:id/participants', (req: Request, res: Response) => {
  const participants = db.prepare(`
    SELECT r.*, v.name, v.phone, v.skills, v.team, v.star_level
    FROM registrations r
    JOIN volunteers v ON r.volunteer_id = v.id
    WHERE r.project_id = ? AND r.status = 'approved'
    ORDER BY r.group_name, r.id
  `).all(req.params.id).map((p: any) => ({
    ...p,
    skills: JSON.parse(p.skills || '[]')
  }))

  res.json({ success: true, data: participants })
})

router.get('/gap/list', (_req: Request, res: Response) => {
  const projects = db.prepare(`
    SELECT p.id, p.name, p.service_type, p.date, p.needed_count,
      COUNT(r.id) as registered_count,
      (p.needed_count - COUNT(r.id)) as gap_count
    FROM projects p
    LEFT JOIN registrations r ON p.id = r.project_id AND r.status = 'approved'
    WHERE p.status IN ('recruiting', 'closed')
    GROUP BY p.id
    HAVING gap_count > 0
    ORDER BY gap_count DESC
  `).all()

  res.json({ success: true, data: projects })
})

export default router
