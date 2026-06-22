import { useEffect, useState } from 'react'
import { Search, Check, X, Clock, Users, Award, ListChecks } from 'lucide-react'
import api from '@/lib/api'
import { getStatusColor, getStatusLabel, getServiceTypeColor, SERVICE_TYPES, renderStars } from '@/lib/constants'
import { cn } from '@/lib/utils'

interface Project {
  id: number
  name: string
  service_type: string
  date: string
  needed_count: number
  status: string
}

interface Registration {
  id: number
  volunteer_id: number
  project_id: number
  status: string
  skill_match_score: number
  time_match_score?: number
  total_match_score?: number
  group_name: string
  position: string
  name: string
  phone: string
  team: string
  star_level: number
  total_hours: number
  skills: string[]
}

export default function Registrations() {
  const [projects, setProjects] = useState<Project[]>([])
  const [selectedProject, setSelectedProject] = useState<Project | null>(null)
  const [registrations, setRegistrations] = useState<Registration[]>([])
  const [statusFilter, setStatusFilter] = useState('all')
  const [rankedVolunteers, setRankedVolunteers] = useState<any[]>([])
  const [showRanking, setShowRanking] = useState(false)
  const [editingSchedule, setEditingSchedule] = useState<Registration | null>(null)
  const [scheduleForm, setScheduleForm] = useState({ group_name: '', position: '' })

  useEffect(() => {
    loadProjects()
  }, [])

  useEffect(() => {
    if (selectedProject) {
      loadRegistrations()
      loadRankedVolunteers()
    }
  }, [selectedProject, statusFilter])

  const loadProjects = async () => {
    const res = await api.get('/projects?status=recruiting&pageSize=50')
    if (res.success) {
      setProjects(res.data as Project[])
      if ((res.data as Project[]).length > 0) {
        setSelectedProject((res.data as Project[])[0])
      }
    }
  }

  const loadRegistrations = async () => {
    if (!selectedProject) return
    let url = `/registrations/project/${selectedProject.id}`
    if (statusFilter !== 'all') {
      url += `?status=${statusFilter}`
    }
    const res = await api.get(url)
    if (res.success) {
      setRegistrations(res.data as Registration[])
    }
  }

  const loadRankedVolunteers = async () => {
    if (!selectedProject) return
    const res = await api.post(`/registrations/ranked/${selectedProject.id}`)
    if (res.success) {
      setRankedVolunteers(res.data as any[])
    }
  }

  const handleApprove = async (id: number) => {
    const res = await api.put(`/registrations/${id}/approve`)
    if (res.success) {
      loadRegistrations()
    }
  }

  const handleReject = async (id: number) => {
    const res = await api.put(`/registrations/${id}/reject`)
    if (res.success) {
      loadRegistrations()
    }
  }

  const handleWaitlist = async (id: number) => {
    const res = await api.put(`/registrations/${id}/waitlist`)
    if (res.success) {
      loadRegistrations()
    }
  }

  const handleGenerateRoster = async () => {
    if (!selectedProject) return
    if (!confirm('确定生成最终名单？系统将按匹配度自动录用。')) return
    const res = await api.post(`/registrations/project/${selectedProject.id}/generate-roster`)
    if (res.success) {
      alert(res.message)
      loadRegistrations()
      loadProjects()
    }
  }

  const handleQuickRegister = async (volunteerId: number) => {
    if (!selectedProject) return
    const res = await api.post('/registrations', {
      volunteer_id: volunteerId,
      project_id: selectedProject.id,
    })
    if (res.success) {
      loadRegistrations()
      loadRankedVolunteers()
    } else {
      alert(res.error || '报名失败')
    }
  }

  const openScheduleEdit = (reg: Registration) => {
    setEditingSchedule(reg)
    setScheduleForm({ group_name: reg.group_name, position: reg.position })
  }

  const saveSchedule = async () => {
    if (!editingSchedule) return
    const res = await api.put(`/registrations/${editingSchedule.id}/schedule`, scheduleForm)
    if (res.success) {
      setEditingSchedule(null)
      loadRegistrations()
    }
  }

  const approvedCount = registrations.filter(r => r.status === 'approved').length
  const pendingCount = registrations.filter(r => r.status === 'pending').length

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex-1 min-w-64">
            <label className="block text-sm text-gray-600 mb-1">选择项目</label>
            <select
              value={selectedProject?.id || ''}
              onChange={e => {
                const p = projects.find(p => p.id === Number(e.target.value))
                setSelectedProject(p || null)
              }}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
            >
              <option value="">请选择项目</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name} ({p.date})</option>
              ))}
            </select>
          </div>

          {selectedProject && (
            <div className="flex gap-6 text-sm">
              <div className="text-center">
                <p className="text-2xl font-bold text-gray-800">{selectedProject.needed_count}</p>
                <p className="text-gray-500">需招募</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-green-500">{approvedCount}</p>
                <p className="text-gray-500">已录用</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-yellow-500">{pendingCount}</p>
                <p className="text-gray-500">待审核</p>
              </div>
              <div className="text-center">
                <p className={cn('text-2xl font-bold', approvedCount >= selectedProject.needed_count ? 'text-green-500' : 'text-red-500')}>
                  {Math.max(0, selectedProject.needed_count - approvedCount)}
                </p>
                <p className="text-gray-500">缺口</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {selectedProject && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100">
              <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                <h3 className="font-semibold text-gray-800">报名列表</h3>
                <div className="flex items-center gap-3">
                  <select
                    value={statusFilter}
                    onChange={e => setStatusFilter(e.target.value)}
                    className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg"
                  >
                    <option value="all">全部状态</option>
                    <option value="pending">待审核</option>
                    <option value="approved">已录用</option>
                    <option value="rejected">未录用</option>
                    <option value="waitlist">候补</option>
                  </select>
                  {pendingCount > 0 && (
                    <button
                      onClick={handleGenerateRoster}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-red-500 text-white rounded-lg hover:bg-red-600"
                    >
                      <ListChecks size={16} />
                      生成名单
                    </button>
                  )}
                </div>
              </div>

              <div className="divide-y divide-gray-50 max-h-[500px] overflow-auto">
                {registrations.map((reg, idx) => (
                  <div key={reg.id} className="p-4 hover:bg-gray-50">
                    <div className="flex items-start gap-4">
                      <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center text-red-500 font-medium text-sm flex-shrink-0">
                        {idx + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-gray-800">{reg.name}</span>
                          <span className="text-yellow-500 text-sm">{renderStars(reg.star_level)}</span>
                          <span className={cn('px-2 py-0.5 text-xs rounded-full', getStatusColor(reg.status, 'registration'))}>
                            {getStatusLabel(reg.status, 'registration')}
                          </span>
                        </div>
                        <p className="text-sm text-gray-500 mt-1">
                          {reg.phone} · {reg.team} · {reg.total_hours}h
                        </p>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {reg.skills.slice(0, 4).map(s => (
                            <span key={s} className="px-2 py-0.5 bg-blue-50 text-blue-600 text-xs rounded">
                              {s}
                            </span>
                          ))}
                        </div>
                        {reg.group_name || reg.position ? (
                          <div className="flex gap-2 mt-2">
                            {reg.group_name && (
                              <span className="px-2 py-0.5 bg-purple-100 text-purple-600 text-xs rounded">
                                {reg.group_name}
                              </span>
                            )}
                            {reg.position && (
                              <span className="px-2 py-0.5 bg-green-100 text-green-600 text-xs rounded">
                                {reg.position}
                              </span>
                            )}
                          </div>
                        ) : null}
                        <div className="mt-2">
                          <div className="flex items-center gap-2 text-xs text-gray-500">
                            <span>技能匹配度：</span>
                            <div className="flex-1 max-w-32 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-blue-500 rounded-full"
                                style={{ width: `${Math.round(reg.skill_match_score * 100)}%` }}
                              />
                            </div>
                            <span>{Math.round(reg.skill_match_score * 100)}%</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        {reg.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleApprove(reg.id)}
                              className="p-1.5 text-green-500 hover:bg-green-50 rounded"
                              title="录用"
                            >
                              <Check size={18} />
                            </button>
                            <button
                              onClick={() => handleWaitlist(reg.id)}
                              className="p-1.5 text-yellow-500 hover:bg-yellow-50 rounded"
                              title="候补"
                            >
                              <Clock size={18} />
                            </button>
                            <button
                              onClick={() => handleReject(reg.id)}
                              className="p-1.5 text-red-500 hover:bg-red-50 rounded"
                              title="拒绝"
                            >
                              <X size={18} />
                            </button>
                          </>
                        )}
                        {reg.status === 'approved' && (
                          <button
                            onClick={() => openScheduleEdit(reg)}
                            className="px-2 py-1 text-xs text-blue-500 hover:bg-blue-50 rounded"
                          >
                            排班设置
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                {registrations.length === 0 && (
                  <div className="p-12 text-center text-gray-400">
                    暂无报名记录
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100">
              <div className="p-4 border-b border-gray-100">
                <button
                  onClick={() => setShowRanking(!showRanking)}
                  className="w-full flex items-center justify-between text-left"
                >
                  <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                    <Award size={18} className="text-yellow-500" />
                    智能匹配推荐
                  </h3>
                  <span className="text-sm text-gray-400">{showRanking ? '收起' : '展开'}</span>
                </button>
              </div>

              {showRanking && (
                <div className="divide-y divide-gray-50 max-h-[500px] overflow-auto">
                  {rankedVolunteers.map((v, idx) => (
                    <div key={v.id} className="p-3 hover:bg-gray-50">
                      <div className="flex items-start gap-3">
                        <span className={`w-6 h-6 flex items-center justify-center rounded-full text-xs font-bold ${
                          idx === 0 ? 'bg-yellow-400 text-white' :
                          idx === 1 ? 'bg-gray-300 text-gray-700' :
                          idx === 2 ? 'bg-orange-400 text-white' : 'bg-gray-100 text-gray-500'
                        }`}>
                          {idx + 1}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-gray-800 text-sm">{v.name}</span>
                            {v.is_registered && (
                              <span className="text-xs text-green-500">已报名</span>
                            )}
                          </div>
                          <div className="mt-1">
                            <div className="flex items-center gap-1 text-xs text-gray-500">
                              <span>匹配度</span>
                              <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-orange-500 rounded-full"
                                  style={{ width: `${Math.round((v.total_match_score || 0) * 100)}%` }}
                                />
                              </div>
                              <span className="font-medium text-orange-500">
                                {Math.round((v.total_match_score || 0) * 100)}%
                              </span>
                            </div>
                          </div>
                          {!v.is_registered && (
                            <button
                              onClick={() => handleQuickRegister(v.id)}
                              className="mt-2 px-2 py-1 text-xs bg-red-500 text-white rounded hover:bg-red-600"
                            >
                              快速报名
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
              <h3 className="font-semibold text-gray-800 mb-3">分组排班</h3>
              <div className="text-sm text-gray-500 mb-3">
                点击"排班设置"可对已录用志愿者进行分组和岗位分配
              </div>
              <div className="space-y-2">
                {['第一组', '第二组', '第三组', '机动组'].map(group => {
                  const count = registrations.filter(r => r.group_name === group && r.status === 'approved').length
                  return (
                    <div key={group} className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">{group}</span>
                      <span className="text-gray-800 font-medium">{count} 人</span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {editingSchedule && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-md">
            <div className="p-5 border-b border-gray-100">
              <h3 className="text-lg font-semibold text-gray-800">排班设置 - {editingSchedule.name}</h3>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">分组</label>
                <select
                  value={scheduleForm.group_name}
                  onChange={e => setScheduleForm(prev => ({ ...prev, group_name: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                >
                  <option value="">请选择</option>
                  <option value="第一组">第一组</option>
                  <option value="第二组">第二组</option>
                  <option value="第三组">第三组</option>
                  <option value="第四组">第四组</option>
                  <option value="机动组">机动组</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">岗位</label>
                <select
                  value={scheduleForm.position}
                  onChange={e => setScheduleForm(prev => ({ ...prev, position: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                >
                  <option value="">请选择</option>
                  <option value="领队">领队</option>
                  <option value="副领队">副领队</option>
                  <option value="队员">队员</option>
                  <option value="记录员">记录员</option>
                  <option value="摄影师">摄影师</option>
                  <option value="后勤">后勤</option>
                  <option value="安全员">安全员</option>
                </select>
              </div>
            </div>
            <div className="p-5 border-t border-gray-100 flex justify-end gap-3">
              <button
                onClick={() => setEditingSchedule(null)}
                className="px-4 py-2 text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50"
              >
                取消
              </button>
              <button
                onClick={saveSchedule}
                className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
              >
                保存
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
