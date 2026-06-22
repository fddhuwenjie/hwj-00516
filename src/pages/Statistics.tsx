import { useEffect, useState } from 'react'
import {
  BarChart3, PieChart, TrendingUp, Users, Calendar, Clock, Award,
  AlertTriangle
} from 'lucide-react'
import api from '@/lib/api'
import { getServiceTypeColor } from '@/lib/constants'
import { cn } from '@/lib/utils'

export default function Statistics() {
  const [overview, setOverview] = useState<any>(null)
  const [serviceTypeDist, setServiceTypeDist] = useState<any[]>([])
  const [teamContribution, setTeamContribution] = useState<any[]>([])
  const [monthlyHours, setMonthlyHours] = useState<any[]>([])
  const [gapProjects, setGapProjects] = useState<any[]>([])
  const [starDistribution, setStarDistribution] = useState<any[]>([])
  const [topVolunteers, setTopVolunteers] = useState<any[]>([])
  const [projectCompletion, setProjectCompletion] = useState<any[]>([])

  useEffect(() => {
    loadAllData()
  }, [])

  const loadAllData = async () => {
    const [
      ov, std, tc, mh, gp, sd, tv, pc
    ] = await Promise.all([
      api.get('/statistics/overview'),
      api.get('/statistics/service-type-distribution'),
      api.get('/statistics/team-contribution'),
      api.get('/statistics/monthly-total-hours'),
      api.get('/statistics/gap-projects'),
      api.get('/statistics/star-distribution'),
      api.get('/statistics/top-volunteers?limit=10'),
      api.get('/statistics/project-completion-rate'),
    ])

    if (ov.success) setOverview(ov.data)
    if (std.success) setServiceTypeDist(std.data || [])
    if (tc.success) setTeamContribution(tc.data || [])
    if (mh.success) setMonthlyHours(mh.data || [])
    if (gp.success) setGapProjects(gp.data || [])
    if (sd.success) setStarDistribution(sd.data || [])
    if (tv.success) setTopVolunteers(tv.data || [])
    if (pc.success) setProjectCompletion(pc.data || [])
  }

  const maxTeamHours = Math.max(...teamContribution.map(t => t.total_hours), 1)
  const maxMonthlyHours = Math.max(...monthlyHours.map(m => m.total_hours), 1)
  const maxTypeHours = Math.max(...serviceTypeDist.map(t => t.total_hours), 1)

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-100 rounded-lg">
              <Users className="text-blue-600" size={24} />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{overview?.total_volunteers || 0}</p>
              <p className="text-sm text-gray-500">注册志愿者</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-green-100 rounded-lg">
              <Calendar className="text-green-600" size={24} />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{overview?.total_projects || 0}</p>
              <p className="text-sm text-gray-500">公益项目</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-orange-100 rounded-lg">
              <Clock className="text-orange-600" size={24} />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{overview?.total_hours || 0}h</p>
              <p className="text-sm text-gray-500">总服务时长</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-purple-100 rounded-lg">
              <Award className="text-purple-600" size={24} />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{overview?.completion_rate || 0}%</p>
              <p className="text-sm text-gray-500">项目完成率</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <PieChart size={20} className="text-blue-500" />
            服务类型分布
          </h3>
          <div className="space-y-3">
            {serviceTypeDist.map((type, idx) => (
              <div key={idx} className="flex items-center gap-3">
                <span className={cn(
                  'w-20 text-sm px-2 py-1 rounded text-center',
                  getServiceTypeColor(type.service_type)
                )}>
                  {type.service_type}
                </span>
                <div className="flex-1 h-6 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-400 to-blue-600 rounded-full transition-all"
                    style={{ width: `${(type.total_hours / maxTypeHours) * 100}%` }}
                  />
                </div>
                <span className="text-sm font-medium text-gray-700 w-20 text-right">
                  {type.total_hours?.toFixed?.(1) || 0}h
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <TrendingUp size={20} className="text-green-500" />
            月度服务总时长
          </h3>
          <div className="h-48 flex items-end gap-2">
            {monthlyHours.map((month, idx) => (
              <div key={idx} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-xs text-gray-500">{month.total_hours?.toFixed?.(0) || 0}h</span>
                <div
                  className="w-full bg-gradient-to-t from-green-400 to-green-600 rounded-t-md transition-all"
                  style={{ height: `${(month.total_hours / maxMonthlyHours) * 100}%`, minHeight: '4px' }}
                />
                <span className="text-xs text-gray-400">{month.month?.slice(5) || ''}</span>
              </div>
            ))}
            {monthlyHours.length === 0 && (
              <p className="m-auto text-gray-400">暂无数据</p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <Users size={20} className="text-purple-500" />
            团队贡献排行
          </h3>
          <div className="space-y-3">
            {teamContribution.map((team, idx) => (
              <div key={idx} className="flex items-center gap-3">
                <span className={`w-6 h-6 flex items-center justify-center rounded-full text-xs font-bold ${
                  idx === 0 ? 'bg-yellow-400 text-white' :
                  idx === 1 ? 'bg-gray-300 text-gray-700' :
                  idx === 2 ? 'bg-orange-400 text-white' : 'bg-gray-100 text-gray-500'
                }`}>
                  {idx + 1}
                </span>
                <span className="w-24 text-sm text-gray-700 truncate">{team.team}</span>
                <div className="flex-1 h-5 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-purple-400 to-purple-600 rounded-full"
                    style={{ width: `${(team.total_hours / maxTeamHours) * 100}%` }}
                  />
                </div>
                <span className="text-sm font-medium text-gray-700 w-16 text-right">
                  {team.total_hours?.toFixed?.(0) || 0}h
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <AlertTriangle size={20} className="text-red-500" />
            人员缺口项目
          </h3>
          <div className="space-y-2 max-h-64 overflow-auto">
            {gapProjects.map((p, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-800 text-sm">{p.name}</p>
                  <p className="text-xs text-gray-500">{p.date} · {p.location}</p>
                </div>
                <div className="text-right">
                  <p className="text-red-500 font-bold">缺 {p.gap_count} 人</p>
                  <p className="text-xs text-gray-500">需 {p.needed_count} 人</p>
                </div>
              </div>
            ))}
            {gapProjects.length === 0 && (
              <p className="text-center text-gray-400 py-8">暂无缺口项目</p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <BarChart3 size={20} className="text-orange-500" />
            项目完成率
          </h3>
          <div className="space-y-3">
            {projectCompletion.map((status, idx) => {
              const statusMap: Record<string, { label: string; color: string }> = {
                recruiting: { label: '招募中', color: 'bg-green-500' },
                closed: { label: '报名截止', color: 'bg-yellow-500' },
                ongoing: { label: '进行中', color: 'bg-blue-500' },
                completed: { label: '已完成', color: 'bg-gray-500' },
                cancelled: { label: '已取消', color: 'bg-red-500' },
              }
              const info = statusMap[status.status] || { label: status.status, color: 'bg-gray-400' }
              const total = projectCompletion.reduce((sum, s) => sum + s.count, 0)
              return (
                <div key={idx} className="flex items-center gap-3">
                  <span className="w-20 text-sm text-gray-700">{info.label}</span>
                  <div className="flex-1 h-5 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${info.color} rounded-full`}
                      style={{ width: `${total > 0 ? (status.count / total) * 100 : 0}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium text-gray-700 w-20 text-right">
                    {status.count} 个 ({status.rate}%)
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <Award size={20} className="text-yellow-500" />
            个人时长Top10
          </h3>
          <div className="space-y-2">
            {topVolunteers.map((v, idx) => (
              <div key={v.id} className="flex items-center gap-3">
                <span className={`w-6 h-6 flex items-center justify-center rounded-full text-xs font-bold ${
                  idx === 0 ? 'bg-yellow-400 text-white' :
                  idx === 1 ? 'bg-gray-300 text-gray-700' :
                  idx === 2 ? 'bg-orange-400 text-white' : 'bg-gray-100 text-gray-500'
                }`}>
                  {idx + 1}
                </span>
                <span className="flex-1 text-sm text-gray-700">{v.name}</span>
                <span className="text-yellow-500 text-sm">{'★'.repeat(v.star_level)}</span>
                <span className="text-sm font-medium text-gray-800 w-16 text-right">{v.total_hours}h</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
