import { useEffect, useState } from 'react'
import { Users, Calendar, Clock, Award, TrendingUp, TrendingDown } from 'lucide-react'
import api from '@/lib/api'

interface OverviewData {
  total_volunteers: number
  total_projects: number
  total_hours: number
  completed_projects: number
  completion_rate: number
}

export default function Home() {
  const [overview, setOverview] = useState<OverviewData | null>(null)
  const [topVolunteers, setTopVolunteers] = useState<any[]>([])
  const [gapProjects, setGapProjects] = useState<any[]>([])

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    const [ov, tv, gp] = await Promise.all([
      api.get('/statistics/overview'),
      api.get('/statistics/top-volunteers?limit=5'),
      api.get('/statistics/gap-projects'),
    ])
    if (ov.success) setOverview(ov.data as OverviewData)
    if (tv.success) setTopVolunteers(tv.data || [])
    if (gp.success) setGapProjects(gp.data || [])
  }

  const stats = [
    { label: '注册志愿者', value: overview?.total_volunteers || 0, icon: Users, color: 'bg-blue-500' },
    { label: '公益项目', value: overview?.total_projects || 0, icon: Calendar, color: 'bg-green-500' },
    { label: '总服务时长', value: `${overview?.total_hours || 0}h`, icon: Clock, color: 'bg-orange-500' },
    { label: '项目完成率', value: `${overview?.completion_rate || 0}%`, icon: Award, color: 'bg-purple-500' },
  ]

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, idx) => (
          <div key={idx} className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">{stat.label}</p>
                <p className="text-2xl font-bold text-gray-800 mt-1">{stat.value}</p>
              </div>
              <div className={`${stat.color} p-3 rounded-lg text-white`}>
                <stat.icon size={24} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">服务时长排行榜</h3>
          <div className="space-y-3">
            {topVolunteers.map((v, idx) => (
              <div key={v.id} className="flex items-center gap-4">
                <span className={`w-6 h-6 flex items-center justify-center rounded-full text-xs font-bold ${
                  idx === 0 ? 'bg-yellow-400 text-white' :
                  idx === 1 ? 'bg-gray-300 text-gray-700' :
                  idx === 2 ? 'bg-orange-400 text-white' : 'bg-gray-100 text-gray-500'
                }`}>
                  {idx + 1}
                </span>
                <div className="flex-1">
                  <p className="font-medium text-gray-800">{v.name}</p>
                  <p className="text-sm text-gray-500">{v.team}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-gray-800">{v.total_hours}h</p>
                  <p className="text-yellow-500 text-sm">{'★'.repeat(v.star_level)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-800">人员缺口项目</h3>
            <span className="text-sm text-red-500 flex items-center gap-1">
              <TrendingDown size={16} /> 紧急招募
            </span>
          </div>
          <div className="space-y-3">
            {gapProjects.slice(0, 5).map((p) => (
              <div key={p.id} className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
                <div className="flex-1">
                  <p className="font-medium text-gray-800">{p.name}</p>
                  <p className="text-sm text-gray-500">{p.date} · {p.location}</p>
                </div>
                <div className="text-right">
                  <p className="text-red-500 font-semibold">缺 {p.gap_count} 人</p>
                  <p className="text-sm text-gray-500">需 {p.needed_count} 人</p>
                </div>
              </div>
            ))}
            {gapProjects.length === 0 && (
              <p className="text-gray-400 text-center py-8">暂无缺口项目</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
