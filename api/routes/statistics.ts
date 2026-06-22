import { Router, type Request, type Response } from 'express'
import db from '../db.js'

const router = Router()

router.get('/overview', (_req: Request, res: Response) => {
  const totalVolunteers = (db.prepare("SELECT COUNT(*) as count FROM volunteers WHERE status = 'approved'").get() as any).count
  const totalProjects = (db.prepare('SELECT COUNT(*) as count FROM projects').get() as any).count
  const totalHours = (db.prepare('SELECT COALESCE(SUM(actual_hours), 0) as total FROM sign_ins').get() as any).total
  const completedProjects = (db.prepare("SELECT COUNT(*) as count FROM projects WHERE status = 'completed'").get() as any).count

  res.json({
    success: true,
    data: {
      total_volunteers: totalVolunteers,
      total_projects: totalProjects,
      total_hours: Math.round(totalHours * 10) / 10,
      completed_projects: completedProjects,
      completion_rate: totalProjects > 0 ? Math.round(completedProjects / totalProjects * 100) : 0
    }
  })
})

router.get('/project-completion-rate', (_req: Request, res: Response) => {
  const statuses = db.prepare(`
    SELECT status, COUNT(*) as count
    FROM projects
    GROUP BY status
  `).all() as any[]

  const total = statuses.reduce((sum: number, s: any) => sum + s.count, 0)

  res.json({
    success: true,
    data: statuses.map((s: any) => ({
      status: s.status,
      count: s.count,
      rate: total > 0 ? Math.round(s.count / total * 100) : 0
    }))
  })
})

router.get('/service-type-distribution', (_req: Request, res: Response) => {
  const types = db.prepare(`
    SELECT service_type, COUNT(*) as project_count,
      COALESCE((SELECT COUNT(*) FROM sign_ins s
                JOIN projects p2 ON s.project_id = p2.id
                WHERE p2.service_type = p.service_type), 0) as signin_count,
      COALESCE((SELECT SUM(s2.actual_hours) FROM sign_ins s2
                JOIN projects p3 ON s2.project_id = p3.id
                WHERE p3.service_type = p.service_type), 0) as total_hours
    FROM projects p
    GROUP BY service_type
    ORDER BY total_hours DESC
  `).all()

  res.json({ success: true, data: types })
})

router.get('/team-contribution', (_req: Request, res: Response) => {
  const teams = db.prepare(`
    SELECT v.team,
      COUNT(*) as volunteer_count,
      COALESCE(SUM(v.total_hours), 0) as total_hours,
      COALESCE((SELECT COUNT(*) FROM sign_ins s
                JOIN volunteers v2 ON s.volunteer_id = v2.id
                WHERE v2.team = v.team), 0) as signin_count
    FROM volunteers v
    WHERE v.status = 'approved' AND v.team != ''
    GROUP BY v.team
    ORDER BY total_hours DESC
  `).all()

  res.json({ success: true, data: teams })
})

router.get('/personal-hours-trend/:volunteerId', (req: Request, res: Response) => {
  const volunteer = db.prepare('SELECT * FROM volunteers WHERE id = ?').get(req.params.volunteerId)
  if (!volunteer) {
    res.status(404).json({ success: false, error: '志愿者不存在' })
    return
  }

  const monthlyData = db.prepare(`
    SELECT
      strftime('%Y-%m', s.sign_in_time) as month,
      COUNT(*) as signin_count,
      COALESCE(SUM(s.actual_hours), 0) as total_hours
    FROM sign_ins s
    WHERE s.volunteer_id = ?
    GROUP BY strftime('%Y-%m', s.sign_in_time)
    ORDER BY month ASC
    LIMIT 12
  `).all(req.params.volunteerId)

  res.json({ success: true, data: monthlyData })
})

router.get('/gap-projects', (_req: Request, res: Response) => {
  const projects = db.prepare(`
    SELECT p.id, p.name, p.service_type, p.location, p.date, p.needed_count, p.status,
      COUNT(r.id) as approved_count,
      (p.needed_count - COUNT(r.id)) as gap_count
    FROM projects p
    LEFT JOIN registrations r ON p.id = r.project_id AND r.status = 'approved'
    WHERE p.status IN ('recruiting', 'closed')
    GROUP BY p.id
    HAVING gap_count > 0
    ORDER BY p.date ASC
  `).all()

  res.json({ success: true, data: projects })
})

router.get('/monthly-total-hours', (_req: Request, res: Response) => {
  const monthlyData = db.prepare(`
    SELECT
      strftime('%Y-%m', s.sign_in_time) as month,
      COUNT(DISTINCT s.volunteer_id) as volunteer_count,
      COUNT(*) as signin_count,
      COALESCE(SUM(s.actual_hours), 0) as total_hours
    FROM sign_ins s
    WHERE s.sign_in_time IS NOT NULL
    GROUP BY strftime('%Y-%m', s.sign_in_time)
    ORDER BY month DESC
    LIMIT 12
  `).all()

  res.json({ success: true, data: monthlyData.reverse() })
})

router.get('/star-distribution', (_req: Request, res: Response) => {
  const stars = db.prepare(`
    SELECT star_level, COUNT(*) as count
    FROM volunteers
    WHERE status = 'approved'
    GROUP BY star_level
    ORDER BY star_level DESC
  `).all()

  res.json({ success: true, data: stars })
})

router.get('/top-volunteers', (_req: Request, res: Response) => {
  const limit = Number((_req.query as any).limit) || 10
  const volunteers = db.prepare(`
    SELECT id, name, team, total_hours, star_level
    FROM volunteers
    WHERE status = 'approved'
    ORDER BY total_hours DESC
    LIMIT ?
  `).all(limit)

  res.json({ success: true, data: volunteers })
})

export default router
