import { Router, type Request, type Response } from 'express'
import db from '../db.js'

const router = Router()

router.get('/', (_req: Request, res: Response) => {
  const teams = db.prepare(`
    SELECT t.*, COUNT(v.id) as volunteer_count
    FROM teams t
    LEFT JOIN volunteers v ON t.name = v.team AND v.status = 'approved'
    GROUP BY t.id
    ORDER BY t.id ASC
  `).all()

  res.json({ success: true, data: teams })
})

router.get('/:id', (req: Request, res: Response) => {
  const team = db.prepare('SELECT * FROM teams WHERE id = ?').get(req.params.id) as any
  if (!team) {
    res.status(404).json({ success: false, error: '团队不存在' })
    return
  }

  const volunteers = db.prepare(`
    SELECT id, name, phone, total_hours, star_level
    FROM volunteers
    WHERE team = ? AND status = 'approved'
    ORDER BY total_hours DESC
  `).all(team.name)

  team.volunteers = volunteers
  team.volunteer_count = volunteers.length

  res.json({ success: true, data: team })
})

router.post('/', (req: Request, res: Response) => {
  const { name, description } = req.body
  if (!name) {
    res.status(400).json({ success: false, error: '团队名称必填' })
    return
  }

  try {
    const result = db.prepare('INSERT INTO teams (name, description) VALUES (?, ?)').run(name, description || '')
    res.json({ success: true, data: { id: result.lastInsertRowid } })
  } catch (e: any) {
    res.status(400).json({ success: false, error: e.message })
  }
})

router.put('/:id', (req: Request, res: Response) => {
  const { name, description } = req.body
  const result = db.prepare(`
    UPDATE teams SET name = COALESCE(?, name), description = COALESCE(?, description)
    WHERE id = ?
  `).run(name || null, description !== undefined ? description : null, req.params.id)

  if (result.changes === 0) {
    res.status(404).json({ success: false, error: '团队不存在' })
    return
  }
  res.json({ success: true, message: '更新成功' })
})

router.delete('/:id', (req: Request, res: Response) => {
  const result = db.prepare('DELETE FROM teams WHERE id = ?').run(req.params.id)
  if (result.changes === 0) {
    res.status(404).json({ success: false, error: '团队不存在' })
    return
  }
  res.json({ success: true, message: '删除成功' })
})

export default router
