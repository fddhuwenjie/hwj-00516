import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express'
import cors from 'cors'
import path from 'path'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import { initDb } from './db.js'
import { seedData } from './seed.js'
import authRoutes from './routes/auth.js'
import volunteerRoutes from './routes/volunteers.js'
import projectRoutes from './routes/projects.js'
import registrationRoutes from './routes/registrations.js'
import signInRoutes from './routes/signins.js'
import certificateRoutes from './routes/certificates.js'
import statisticsRoutes from './routes/statistics.js'
import teamRoutes from './routes/teams.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

dotenv.config()

initDb()
seedData()

const app: express.Application = express()

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

app.use('/api/auth', authRoutes)
app.use('/api/volunteers', volunteerRoutes)
app.use('/api/projects', projectRoutes)
app.use('/api/registrations', registrationRoutes)
app.use('/api/signins', signInRoutes)
app.use('/api/certificates', certificateRoutes)
app.use('/api/statistics', statisticsRoutes)
app.use('/api/teams', teamRoutes)

app.use(
  '/api/health',
  (req: Request, res: Response, next: NextFunction): void => {
    res.status(200).json({
      success: true,
      message: 'ok',
    })
  },
)

app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('Server error:', error)
  res.status(500).json({
    success: false,
    error: 'Server internal error',
  })
})

app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'API not found',
  })
})

export default app
