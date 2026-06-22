import { useEffect, useState } from 'react'
import { Plus, Search, Edit, Trash2, Eye, RefreshCw, Users } from 'lucide-react'
import api from '@/lib/api'
import { getStatusColor, getStatusLabel, getServiceTypeColor, SERVICE_TYPES, SKILL_OPTIONS } from '@/lib/constants'
import { cn } from '@/lib/utils'

interface Project {
  id: number
  name: string
  service_type: string
  location: string
  date: string
  start_time: string
  end_time: string
  needed_count: number
  required_skills: string[]
  manager_id: number | null
  manager_name?: string
  description: string
  registration_deadline: string
  status: string
  sign_in_code: string | null
  created_at: string
}

export default function Projects() {
  const [projects, setProjects] = useState<Project[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize] = useState(10)
  const [typeFilter, setTypeFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [keyword, setKeyword] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const [showDetail, setShowDetail] = useState<Project | null>(null)
  const [participants, setParticipants] = useState<any[]>([])
  const [volunteers, setVolunteers] = useState<any[]>([])

  const [formData, setFormData] = useState({
    name: '',
    service_type: '',
    location: '',
    date: '',
    start_time: '09:00',
    end_time: '17:00',
    needed_count: 10,
    required_skills: [] as string[],
    manager_id: null as number | null,
    description: '',
    registration_deadline: '',
  })

  useEffect(() => {
    loadProjects()
    loadVolunteers()
  }, [page, typeFilter, statusFilter, keyword])

  const loadProjects = async () => {
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    })
    if (typeFilter !== 'all') params.set('service_type', typeFilter)
    if (statusFilter !== 'all') params.set('status', statusFilter)
    if (keyword) params.set('keyword', keyword)

    const res = await api.get(`/projects?${params.toString()}`)
    if (res.success) {
      setProjects(res.data as Project[])
      setTotal(res.total || 0)
    }
  }

  const loadVolunteers = async () => {
    const res = await api.get('/volunteers?pageSize=100')
    if (res.success) {
      setVolunteers(res.data as any[])
    }
  }

  const handleSubmit = async () => {
    if (!formData.name || !formData.service_type || !formData.location || !formData.date || !formData.registration_deadline) {
      alert('请填写必填项')
      return
    }

    if (editingProject) {
      const res = await api.put(`/projects/${editingProject.id}`, formData)
      if (res.success) {
        alert('更新成功')
        setShowModal(false)
        loadProjects()
      } else {
        alert(res.error || '更新失败')
      }
    } else {
      const res = await api.post('/projects', formData)
      if (res.success) {
        alert('发布成功')
        setShowModal(false)
        loadProjects()
      } else {
        alert(res.error || '发布失败')
      }
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('确定删除该项目？')) return
    const res = await api.delete(`/projects/${id}`)
    if (res.success) {
      loadProjects()
    }
  }

  const handleRefreshCode = async (id: number) => {
    const res = await api.post(`/projects/${id}/refresh-code`)
    if (res.success) {
      alert(`新签到码：${(res.data as any).sign_in_code}`)
      loadProjects()
    }
  }

  const viewDetail = async (p: Project) => {
    setShowDetail(p)
    const res = await api.get(`/projects/${p.id}/participants`)
    if (res.success) {
      setParticipants(res.data as any[])
    }
  }

  const openEdit = (p: Project) => {
    setEditingProject(p)
    setFormData({
      name: p.name,
      service_type: p.service_type,
      location: p.location,
      date: p.date,
      start_time: p.start_time,
      end_time: p.end_time,
      needed_count: p.needed_count,
      required_skills: p.required_skills,
      manager_id: p.manager_id,
      description: p.description,
      registration_deadline: p.registration_deadline,
    })
    setShowModal(true)
  }

  const openAdd = () => {
    const today = new Date()
    const nextWeek = new Date(today.getTime() + 7 * 24 * 3600 * 1000)
    const deadline = new Date(today.getTime() + 5 * 24 * 3600 * 1000)

    setEditingProject(null)
    setFormData({
      name: '',
      service_type: '',
      location: '',
      date: nextWeek.toISOString().split('T')[0],
      start_time: '09:00',
      end_time: '17:00',
      needed_count: 10,
      required_skills: [],
      manager_id: null,
      description: '',
      registration_deadline: deadline.toISOString().split('T')[0],
    })
    setShowModal(true)
  }

  const toggleSkill = (skill: string) => {
    setFormData(prev => ({
      ...prev,
      required_skills: prev.required_skills.includes(skill)
        ? prev.required_skills.filter(s => s !== skill)
        : [...prev.required_skills, skill]
    }))
  }

  const totalPages = Math.ceil(total / pageSize)

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex-1 min-w-64">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="搜索项目名称或地点..."
                value={keyword}
                onChange={e => setKeyword(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
              />
            </div>
          </div>

          <select
            value={typeFilter}
            onChange={e => { setTypeFilter(e.target.value); setPage(1) }}
            className="px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
          >
            <option value="all">全部类型</option>
            {SERVICE_TYPES.map(t => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={e => { setStatusFilter(e.target.value); setPage(1) }}
            className="px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
          >
            <option value="all">全部状态</option>
            <option value="recruiting">招募中</option>
            <option value="closed">报名截止</option>
            <option value="ongoing">进行中</option>
            <option value="completed">已完成</option>
          </select>

          <button
            onClick={openAdd}
            className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
          >
            <Plus size={18} />
            发布项目
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">项目名称</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">服务类型</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">时间地点</th>
              <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">需人数</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">负责人</th>
              <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">状态</th>
              <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {projects.map(p => (
              <tr key={p.id} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <p className="font-medium text-gray-800">{p.name}</p>
                  <p className="text-xs text-gray-400">报名截止：{p.registration_deadline}</p>
                </td>
                <td className="px-4 py-3">
                  <span className={cn('px-2 py-1 text-xs rounded-full', getServiceTypeColor(p.service_type))}>
                    {p.service_type}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-gray-600">
                  <p>{p.date}</p>
                  <p className="text-gray-400">{p.start_time} - {p.end_time}</p>
                  <p className="text-gray-400">{p.location}</p>
                </td>
                <td className="px-4 py-3 text-center font-medium text-gray-800">
                  {p.needed_count}人
                </td>
                <td className="px-4 py-3 text-gray-600">{p.manager_name || '-'}</td>
                <td className="px-4 py-3 text-center">
                  <span className={cn('px-2 py-1 text-xs rounded-full', getStatusColor(p.status, 'project'))}>
                    {getStatusLabel(p.status, 'project')}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-center gap-1">
                    <button
                      onClick={() => viewDetail(p)}
                      className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded"
                      title="详情"
                    >
                      <Eye size={16} />
                    </button>
                    <button
                      onClick={() => openEdit(p)}
                      className="p-1.5 text-gray-400 hover:text-green-500 hover:bg-green-50 rounded"
                      title="编辑"
                    >
                      <Edit size={16} />
                    </button>
                    <button
                      onClick={() => handleRefreshCode(p.id)}
                      className="p-1.5 text-gray-400 hover:text-orange-500 hover:bg-orange-50 rounded"
                      title="刷新签到码"
                    >
                      <RefreshCw size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(p.id)}
                      className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded"
                      title="删除"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {projects.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-gray-400">
                  暂无项目
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between">
            <span className="text-sm text-gray-500">共 {total} 个项目</span>
            <div className="flex gap-1">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1 text-sm border border-gray-200 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                上一页
              </button>
              <span className="px-3 py-1 text-sm text-gray-600">{page} / {totalPages}</span>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-3 py-1 text-sm border border-gray-200 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                下一页
              </button>
            </div>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-auto">
            <div className="p-5 border-b border-gray-100">
              <h3 className="text-lg font-semibold text-gray-800">
                {editingProject ? '编辑项目' : '发布项目'}
              </h3>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">项目名称 *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                  placeholder="请输入项目名称"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">服务类型 *</label>
                  <select
                    value={formData.service_type}
                    onChange={e => setFormData(prev => ({ ...prev, service_type: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                  >
                    <option value="">请选择</option>
                    {SERVICE_TYPES.map(t => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">所需人数 *</label>
                  <input
                    type="number"
                    value={formData.needed_count}
                    onChange={e => setFormData(prev => ({ ...prev, needed_count: Number(e.target.value) }))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                    min={1}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">活动地点 *</label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={e => setFormData(prev => ({ ...prev, location: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                  placeholder="请输入活动地点"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">活动日期 *</label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={e => setFormData(prev => ({ ...prev, date: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">开始时间</label>
                  <input
                    type="time"
                    value={formData.start_time}
                    onChange={e => setFormData(prev => ({ ...prev, start_time: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">结束时间</label>
                  <input
                    type="time"
                    value={formData.end_time}
                    onChange={e => setFormData(prev => ({ ...prev, end_time: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">报名截止 *</label>
                  <input
                    type="date"
                    value={formData.registration_deadline}
                    onChange={e => setFormData(prev => ({ ...prev, registration_deadline: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">负责人</label>
                  <select
                    value={formData.manager_id || ''}
                    onChange={e => setFormData(prev => ({ ...prev, manager_id: e.target.value ? Number(e.target.value) : null }))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                  >
                    <option value="">请选择</option>
                    {volunteers.slice(0, 20).map(v => (
                      <option key={v.id} value={v.id}>{v.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">所需技能</label>
                <div className="flex flex-wrap gap-2">
                  {SKILL_OPTIONS.map(skill => (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => toggleSkill(skill)}
                      className={cn(
                        'px-3 py-1 text-sm rounded-full border transition-colors',
                        formData.required_skills.includes(skill)
                          ? 'bg-red-500 text-white border-red-500'
                          : 'bg-white text-gray-600 border-gray-200 hover:border-red-300'
                      )}
                    >
                      {skill}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">项目说明</label>
                <textarea
                  value={formData.description}
                  onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 min-h-24 resize-none"
                  placeholder="请输入项目说明"
                />
              </div>
            </div>
            <div className="p-5 border-t border-gray-100 flex justify-end gap-3">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50"
              >
                取消
              </button>
              <button
                onClick={handleSubmit}
                className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
              >
                确定
              </button>
            </div>
          </div>
        </div>
      )}

      {showDetail && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-auto">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-800">项目详情</h3>
              <button onClick={() => setShowDetail(null)} className="text-gray-400 hover:text-gray-600">
                <Trash2 size={20} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <h4 className="text-xl font-bold text-gray-800">{showDetail.name}</h4>
                <div className="flex gap-2 mt-2">
                  <span className={cn('px-2 py-1 text-xs rounded-full', getServiceTypeColor(showDetail.service_type))}>
                    {showDetail.service_type}
                  </span>
                  <span className={cn('px-2 py-1 text-xs rounded-full', getStatusColor(showDetail.status, 'project'))}>
                    {getStatusLabel(showDetail.status, 'project')}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">活动日期：</span>
                  <span className="text-gray-800">{showDetail.date}</span>
                </div>
                <div>
                  <span className="text-gray-500">活动时间：</span>
                  <span className="text-gray-800">{showDetail.start_time} - {showDetail.end_time}</span>
                </div>
                <div>
                  <span className="text-gray-500">活动地点：</span>
                  <span className="text-gray-800">{showDetail.location}</span>
                </div>
                <div>
                  <span className="text-gray-500">需要人数：</span>
                  <span className="text-gray-800">{showDetail.needed_count} 人</span>
                </div>
                <div>
                  <span className="text-gray-500">负责人：</span>
                  <span className="text-gray-800">{showDetail.manager_name || '-'}</span>
                </div>
                <div>
                  <span className="text-gray-500">报名截止：</span>
                  <span className="text-gray-800">{showDetail.registration_deadline}</span>
                </div>
              </div>

              {showDetail.sign_in_code && (
                <div className="bg-yellow-50 p-4 rounded-lg">
                  <p className="text-sm text-yellow-700">
                    签到码：<span className="font-mono text-2xl font-bold">{showDetail.sign_in_code}</span>
                  </p>
                </div>
              )}

              <div>
                <p className="text-gray-500 text-sm mb-2">所需技能：</p>
                <div className="flex flex-wrap gap-1">
                  {showDetail.required_skills.map(s => (
                    <span key={s} className="px-2 py-1 bg-blue-50 text-blue-600 text-sm rounded">
                      {s}
                    </span>
                  ))}
                  {showDetail.required_skills.length === 0 && <span className="text-gray-400">无</span>}
                </div>
              </div>

              <div>
                <p className="text-gray-500 text-sm mb-2">项目说明：</p>
                <p className="text-gray-700 whitespace-pre-wrap">{showDetail.description || '暂无'}</p>
              </div>

              <div className="border-t pt-4">
                <div className="flex items-center justify-between mb-3">
                  <h5 className="font-medium text-gray-800 flex items-center gap-2">
                    <Users size={18} /> 已录用志愿者 ({participants.length}人)
                  </h5>
                </div>
                <div className="space-y-2 max-h-60 overflow-auto">
                  {participants.map(p => (
                    <div key={p.id} className="flex items-center gap-3 p-2 bg-gray-50 rounded-lg">
                      <span className="font-medium text-gray-800">{p.name}</span>
                      <span className="text-sm text-gray-500">{p.phone}</span>
                      {p.group_name && (
                        <span className="px-2 py-0.5 bg-purple-100 text-purple-600 text-xs rounded">
                          {p.group_name}
                        </span>
                      )}
                      {p.position && (
                        <span className="px-2 py-0.5 bg-green-100 text-green-600 text-xs rounded">
                          {p.position}
                        </span>
                      )}
                    </div>
                  ))}
                  {participants.length === 0 && (
                    <p className="text-gray-400 text-center py-4">暂无已录用人员</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
