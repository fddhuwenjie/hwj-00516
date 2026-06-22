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

router.get('/', (req: Request, res: Response) => {
  const { status, team, keyword, page = 1, pageSize = 20 } = req.query
  let sql = 'SELECT * FROM volunteers WHERE 1=1'
  const params: any[] = []

  if (status && status !== 'all') {
    sql += ' AND status = ?'
    params.push(status)
  }
  if (team && team !== 'all') {
    sql += ' AND team = ?'
    params.push(team)
  }
  if (keyword) {
    sql += ' AND (name LIKE ? OR phone LIKE ?)'
    params.push(`%${keyword}%`, `%${keyword}%`)
  }

  const countSql = sql.replace('SELECT *', 'SELECT COUNT(*) as total')
  const total = (db.prepare(countSql).get(...params) as any).total

  const offset = (Number(page) - 1) * Number(pageSize)
  sql += ' ORDER BY id DESC LIMIT ? OFFSET ?'
  params.push(Number(pageSize), offset)

  const volunteers = db.prepare(sql).all(...params).map((v: any) => ({
    ...v,
    skills: JSON.parse(v.skills || '[]'),
    available_time: JSON.parse(v.available_time || '[]')
  }))

  res.json({ success: true, data: volunteers, total })
})

router.get('/:id', (req: Request, res: Response) => {
  const volunteer = db.prepare('SELECT * FROM volunteers WHERE id = ?').get(req.params.id) as any
  if (!volunteer) {
    res.status(404).json({ success: false, error: '志愿者不存在' })
    return
  }
  volunteer.skills = JSON.parse(volunteer.skills || '[]')
  volunteer.available_time = JSON.parse(volunteer.available_time || '[]')
  res.json({ success: true, data: volunteer })
})

router.post('/', (req: Request, res: Response) => {
  const { name, phone, skills, available_time, team, emergency_contact } = req.body
  if (!name || !phone) {
    res.status(400).json({ success: false, error: '姓名和手机号必填' })
    return
  }

  try {
    const result = db.prepare(`
      INSERT INTO volunteers (name, phone, skills, available_time, team, emergency_contact, status)
      VALUES (?, ?, ?, ?, ?, ?, 'pending')
    `).run(
      name, phone,
      JSON.stringify(skills || []),
      JSON.stringify(available_time || []),
      team || '',
      emergency_contact || ''
    )
    res.json({ success: true, data: { id: result.lastInsertRowid } })
  } catch (e: any) {
    res.status(400).json({ success: false, error: e.message })
  }
})

router.put('/:id', (req: Request, res: Response) => {
  const { name, phone, skills, available_time, team, emergency_contact, status } = req.body

  const volunteer = db.prepare('SELECT * FROM volunteers WHERE id = ?').get(req.params.id) as any
  if (!volunteer) {
    res.status(404).json({ success: false, error: '志愿者不存在' })
    return
  }

  let totalHours = volunteer.total_hours
  let starLevel = volunteer.star_level
  if (status && status !== volunteer.status) {
    // status change doesn't affect hours
  }

  db.prepare(`
    UPDATE volunteers SET
      name = COALESCE(?, name),
      phone = COALESCE(?, phone),
      skills = COALESCE(?, skills),
      available_time = COALESCE(?, available_time),
      team = COALESCE(?, team),
      emergency_contact = COALESCE(?, emergency_contact),
      status = COALESCE(?, status)
    WHERE id = ?
  `).run(
    name || null,
    phone || null,
    skills !== undefined ? JSON.stringify(skills) : null,
    available_time !== undefined ? JSON.stringify(available_time) : null,
    team !== undefined ? team : null,
    emergency_contact !== undefined ? emergency_contact : null,
    status || null,
    req.params.id
  )

  res.json({ success: true, message: '更新成功' })
})

router.post('/:id/approve', (req: Request, res: Response) => {
  const result = db.prepare("UPDATE volunteers SET status = 'approved' WHERE id = ?").run(req.params.id)
  if (result.changes === 0) {
    res.status(404).json({ success: false, error: '志愿者不存在' })
    return
  }
  res.json({ success: true, message: '审核通过' })
})

router.post('/:id/reject', (req: Request, res: Response) => {
  const result = db.prepare("UPDATE volunteers SET status = 'rejected' WHERE id = ?").run(req.params.id)
  if (result.changes === 0) {
    res.status(404).json({ success: false, error: '志愿者不存在' })
    return
  }
  res.json({ success: true, message: '已拒绝' })
})

router.delete('/:id', (req: Request, res: Response) => {
  const result = db.prepare('DELETE FROM volunteers WHERE id = ?').run(req.params.id)
  if (result.changes === 0) {
    res.status(404).json({ success: false, error: '志愿者不存在' })
    return
  }
  res.json({ success: true, message: '删除成功' })
})

router.get('/ranking/star', (_req: Request, res: Response) => {
  const volunteers = db.prepare(`
    SELECT id, name, team, total_hours, star_level
    FROM volunteers
    WHERE status = 'approved'
    ORDER BY star_level DESC, total_hours DESC
    LIMIT 20
  `).all()

  res.json({ success: true, data: volunteers })
})

router.get('/ranking/hours', (_req: Request, res: Response) => {
  const volunteers = db.prepare(`
    SELECT id, name, team, total_hours, star_level
    FROM volunteers
    WHERE status = 'approved'
    ORDER BY total_hours DESC
    LIMIT 20
  `).all()

  res.json({ success: true, data: volunteers })
})

export default router
