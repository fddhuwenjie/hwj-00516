import { Router, type Request, type Response } from 'express'
import db from '../db.js'

const router = Router()

function generateCertificateNo(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const random = String(Math.floor(100000 + Math.random() * 900000))
  return `VC${year}${month}${random}`
}

function generateCertificateHTML(volunteer: any, project: any | null, hours: number, certificateNo: string): string {
  const projectName = project ? project.name : '志愿服务累计'
  const managerName = project ? (project.manager_name || '项目负责人') : '志愿服务中心'
  const date = project ? project.date : new Date().toISOString().split('T')[0]

  return `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <title>志愿服务证明</title>
    <style>
        body {
            font-family: "Microsoft YaHei", "SimSun", sans-serif;
            background: #f5f5f5;
            padding: 40px;
        }
        .certificate {
            width: 800px;
            margin: 0 auto;
            background: #fff;
            padding: 60px 80px;
            border: 8px double #d4af37;
            box-shadow: 0 4px 20px rgba(0,0,0,0.1);
            position: relative;
        }
        .certificate::before {
            content: '';
            position: absolute;
            top: 10px;
            left: 10px;
            right: 10px;
            bottom: 10px;
            border: 2px solid #d4af37;
            pointer-events: none;
        }
        .header {
            text-align: center;
            margin-bottom: 40px;
        }
        .title {
            font-size: 36px;
            color: #8B0000;
            margin: 0 0 10px 0;
            letter-spacing: 8px;
            font-weight: bold;
        }
        .subtitle {
            font-size: 18px;
            color: #666;
            margin: 0;
        }
        .cert-no {
            text-align: right;
            color: #999;
            font-size: 14px;
            margin-bottom: 30px;
        }
        .content {
            font-size: 18px;
            line-height: 2;
            color: #333;
            text-align: justify;
        }
        .content p {
            text-indent: 2em;
            margin: 15px 0;
        }
        .highlight {
            font-weight: bold;
            color: #8B0000;
            font-size: 22px;
        }
        .stars {
            color: #FFD700;
            font-size: 20px;
        }
        .footer {
            margin-top: 60px;
            text-align: right;
        }
        .footer p {
            margin: 8px 0;
            color: #333;
        }
        .seal {
            display: inline-block;
            width: 100px;
            height: 100px;
            border: 3px solid #d32f2f;
            border-radius: 50%;
            color: #d32f2f;
            text-align: center;
            line-height: 94px;
            font-size: 14px;
            font-weight: bold;
            transform: rotate(-15deg);
            margin-top: 20px;
            opacity: 0.8;
        }
    </style>
</head>
<body>
    <div class="certificate">
        <div class="header">
            <h1 class="title">志愿服务证明</h1>
            <p class="subtitle">VOLUNTEER SERVICE CERTIFICATE</p>
        </div>
        <div class="cert-no">证书编号：${certificateNo}</div>
        <div class="content">
            <p>兹证明<span class="highlight">${volunteer.name}</span>同志（身份证/手机号：${volunteer.phone}），系我单位注册志愿者，星级等级为<span class="stars">${'★'.repeat(volunteer.star_level)}</span>（${volunteer.star_level}星）。</p>
            <p>该志愿者于<span class="highlight">${date}</span>参加了<span class="highlight">${projectName}</span>志愿服务项目，服务时长共计<span class="highlight">${hours}</span>小时。</p>
            <p>项目负责人：${managerName}</p>
            <p>特此证明，以资鼓励。</p>
        </div>
        <div class="footer">
            <p>志愿服务中心</p>
            <p>${new Date().toLocaleDateString('zh-CN')}</p>
            <div class="seal">志愿服务<br>专用章</div>
        </div>
    </div>
</body>
</html>
  `
}

router.get('/', (_req: Request, res: Response) => {
  const certificates = db.prepare(`
    SELECT c.*, v.name as volunteer_name, v.star_level, p.name as project_name
    FROM certificates c
    JOIN volunteers v ON c.volunteer_id = v.id
    LEFT JOIN projects p ON c.project_id = p.id
    ORDER BY c.issued_at DESC
    LIMIT 50
  `).all()

  res.json({ success: true, data: certificates })
})

router.get('/volunteer/:volunteerId', (req: Request, res: Response) => {
  const certificates = db.prepare(`
    SELECT c.*, p.name as project_name
    FROM certificates c
    LEFT JOIN projects p ON c.project_id = p.id
    WHERE c.volunteer_id = ?
    ORDER BY c.issued_at DESC
  `).all(req.params.volunteerId)

  res.json({ success: true, data: certificates })
})

router.get('/:id', (req: Request, res: Response) => {
  const cert = db.prepare(`
    SELECT c.*, v.name as volunteer_name, v.phone, v.star_level, v.team,
           p.name as project_name, p.manager_id, m.name as manager_name, p.date as project_date
    FROM certificates c
    JOIN volunteers v ON c.volunteer_id = v.id
    LEFT JOIN projects p ON c.project_id = p.id
    LEFT JOIN volunteers m ON p.manager_id = m.id
    WHERE c.id = ?
  `).get(req.params.id) as any

  if (!cert) {
    res.status(404).json({ success: false, error: '证书不存在' })
    return
  }

  res.json({ success: true, data: cert })
})

router.get('/:id/html', (req: Request, res: Response) => {
  const cert = db.prepare(`
    SELECT c.*, v.name, v.phone, v.star_level, v.team,
           p.name as project_name, p.date, m.name as manager_name
    FROM certificates c
    JOIN volunteers v ON c.volunteer_id = v.id
    LEFT JOIN projects p ON c.project_id = p.id
    LEFT JOIN volunteers m ON p.manager_id = m.id
    WHERE c.id = ?
  `).get(req.params.id) as any

  if (!cert) {
    res.status(404).json({ success: false, error: '证书不存在' })
    return
  }

  const html = cert.content_html || generateCertificateHTML(cert, cert, cert.hours, cert.certificate_no)
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.send(html)
})

router.post('/project/:projectId/volunteer/:volunteerId', (req: Request, res: Response) => {
  const volunteer = db.prepare('SELECT * FROM volunteers WHERE id = ?').get(req.params.volunteerId) as any
  if (!volunteer) {
    res.status(404).json({ success: false, error: '志愿者不存在' })
    return
  }

  const project = db.prepare(`
    SELECT p.*, v.name as manager_name
    FROM projects p LEFT JOIN volunteers v ON p.manager_id = v.id
    WHERE p.id = ?
  `).get(req.params.projectId) as any

  if (!project) {
    res.status(404).json({ success: false, error: '项目不存在' })
    return
  }

  const signIn = db.prepare(
    'SELECT actual_hours FROM sign_ins WHERE volunteer_id = ? AND project_id = ?'
  ).get(req.params.volunteerId, req.params.projectId) as any

  const hours = signIn ? signIn.actual_hours : 0
  const certNo = generateCertificateNo()
  const html = generateCertificateHTML(volunteer, project, hours, certNo)

  const result = db.prepare(`
    INSERT INTO certificates (volunteer_id, project_id, certificate_no, hours, content_html)
    VALUES (?, ?, ?, ?, ?)
  `).run(req.params.volunteerId, req.params.projectId, certNo, hours, html)

  res.json({ success: true, data: { id: result.lastInsertRowid, certificate_no: certNo } })
})

router.post('/volunteer/:volunteerId/cumulative', (req: Request, res: Response) => {
  const volunteer = db.prepare('SELECT * FROM volunteers WHERE id = ?').get(req.params.volunteerId) as any
  if (!volunteer) {
    res.status(404).json({ success: false, error: '志愿者不存在' })
    return
  }

  const certNo = generateCertificateNo()
  const html = generateCertificateHTML(volunteer, null, volunteer.total_hours, certNo)

  const result = db.prepare(`
    INSERT INTO certificates (volunteer_id, certificate_no, hours, content_html)
    VALUES (?, ?, ?, ?)
  `).run(req.params.volunteerId, certNo, volunteer.total_hours, html)

  res.json({ success: true, data: { id: result.lastInsertRowid, certificate_no: certNo } })
})

router.delete('/:id', (req: Request, res: Response) => {
  const result = db.prepare('DELETE FROM certificates WHERE id = ?').run(req.params.id)
  if (result.changes === 0) {
    res.status(404).json({ success: false, error: '证书不存在' })
    return
  }
  res.json({ success: true, message: '删除成功' })
})

export default router
