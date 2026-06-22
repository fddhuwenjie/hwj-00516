import { useEffect, useState } from 'react'
import { Plus, Search, Edit, Trash2, Check, X, Eye } from 'lucide-react'
import api from '@/lib/api'
import { getStatusColor, getStatusLabel, renderStars, SKILL_OPTIONS, TIME_SLOT_OPTIONS, TEAM_OPTIONS } from '@/lib/constants'
import { cn } from '@/lib/utils'

interface Volunteer {
  id: number
  name: string
  phone: string
  skills: string[]
  available_time: string[]
  team: string
  total_hours: number
  star_level: number
  emergency_contact: string
  status: string
  created_at: string
}

export default function Volunteers() {
  const [volunteers, setVolunteers] = useState<Volunteer[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize] = useState(10)
  const [statusFilter, setStatusFilter] = useState('all')
  const [teamFilter, setTeamFilter] = useState('all')
  const [keyword, setKeyword] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingVolunteer, setEditingVolunteer] = useState<Volunteer | null>(null)
  const [showDetail, setShowDetail] = useState<Volunteer | null>(null)

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    skills: [] as string[],
    available_time: [] as string[],
    team: '',
    emergency_contact: '',
  })

  useEffect(() => {
    loadVolunteers()
  }, [page, statusFilter, teamFilter, keyword])

  const loadVolunteers = async () => {
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    })
    if (statusFilter !== 'all') params.set('status', statusFilter)
    if (teamFilter !== 'all') params.set('team', teamFilter)
    if (keyword) params.set('keyword', keyword)

    const res = await api.get(`/volunteers?${params.toString()}`)
    if (res.success) {
      setVolunteers(res.data as Volunteer[])
      setTotal(res.total || 0)
    }
  }

  const handleSubmit = async () => {
    if (!formData.name || !formData.phone) {
      alert('请填写姓名和手机号')
      return
    }

    if (editingVolunteer) {
      const res = await api.put(`/volunteers/${editingVolunteer.id}`, formData)
      if (res.success) {
        alert('更新成功')
        setShowModal(false)
        loadVolunteers()
      } else {
        alert(res.error || '更新失败')
      }
    } else {
      const res = await api.post('/volunteers', formData)
      if (res.success) {
        alert('添加成功')
        setShowModal(false)
        loadVolunteers()
      } else {
        alert(res.error || '添加失败')
      }
    }
  }

  const handleApprove = async (id: number) => {
    if (!confirm('确定通过审核？')) return
    const res = await api.post(`/volunteers/${id}/approve`)
    if (res.success) {
      loadVolunteers()
    }
  }

  const handleReject = async (id: number) => {
    if (!confirm('确定拒绝？')) return
    const res = await api.post(`/volunteers/${id}/reject`)
    if (res.success) {
      loadVolunteers()
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('确定删除？')) return
    const res = await api.delete(`/volunteers/${id}`)
    if (res.success) {
      loadVolunteers()
    }
  }

  const openEdit = (v: Volunteer) => {
    setEditingVolunteer(v)
    setFormData({
      name: v.name,
      phone: v.phone,
      skills: v.skills,
      available_time: v.available_time,
      team: v.team,
      emergency_contact: v.emergency_contact,
    })
    setShowModal(true)
  }

  const openAdd = () => {
    setEditingVolunteer(null)
    setFormData({
      name: '',
      phone: '',
      skills: [],
      available_time: [],
      team: '',
      emergency_contact: '',
    })
    setShowModal(true)
  }

  const toggleSkill = (skill: string) => {
    setFormData(prev => ({
      ...prev,
      skills: prev.skills.includes(skill)
        ? prev.skills.filter(s => s !== skill)
        : [...prev.skills, skill]
    }))
  }

  const toggleTime = (time: string) => {
    setFormData(prev => ({
      ...prev,
      available_time: prev.available_time.includes(time)
        ? prev.available_time.filter(t => t !== time)
        : [...prev.available_time, time]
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
                placeholder="搜索姓名或手机号..."
                value={keyword}
                onChange={e => setKeyword(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
              />
            </div>
          </div>

          <select
            value={statusFilter}
            onChange={e => { setStatusFilter(e.target.value); setPage(1) }}
            className="px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
          >
            <option value="all">全部状态</option>
            <option value="pending">待审核</option>
            <option value="approved">已通过</option>
            <option value="rejected">已拒绝</option>
          </select>

          <select
            value={teamFilter}
            onChange={e => { setTeamFilter(e.target.value); setPage(1) }}
            className="px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
          >
            <option value="all">全部团队</option>
            {TEAM_OPTIONS.map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>

          <button
            onClick={openAdd}
            className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
          >
            <Plus size={18} />
            添加志愿者
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">姓名</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">手机号</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">团队</th>
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">技能标签</th>
              <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">星级</th>
              <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">累计时长</th>
              <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">状态</th>
              <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {volunteers.map(v => (
              <tr key={v.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-800">{v.name}</td>
                <td className="px-4 py-3 text-gray-600">{v.phone}</td>
                <td className="px-4 py-3 text-gray-600">{v.team || '-'}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {v.skills.slice(0, 3).map(s => (
                      <span key={s} className="px-2 py-0.5 bg-blue-50 text-blue-600 text-xs rounded">
                        {s}
                      </span>
                    ))}
                    {v.skills.length > 3 && (
                      <span className="px-2 py-0.5 text-gray-400 text-xs">+{v.skills.length - 3}</span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 text-center text-yellow-500">{renderStars(v.star_level)}</td>
                <td className="px-4 py-3 text-center font-medium text-gray-800">{v.total_hours}h</td>
                <td className="px-4 py-3 text-center">
                  <span className={cn('px-2 py-1 text-xs rounded-full', getStatusColor(v.status, 'volunteer'))}>
                    {getStatusLabel(v.status, 'volunteer')}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-center gap-1">
                    <button
                      onClick={() => setShowDetail(v)}
                      className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded"
                      title="查看"
                    >
                      <Eye size={16} />
                    </button>
                    <button
                      onClick={() => openEdit(v)}
                      className="p-1.5 text-gray-400 hover:text-green-500 hover:bg-green-50 rounded"
                      title="编辑"
                    >
                      <Edit size={16} />
                    </button>
                    {v.status === 'pending' && (
                      <>
                        <button
                          onClick={() => handleApprove(v.id)}
                          className="p-1.5 text-gray-400 hover:text-green-500 hover:bg-green-50 rounded"
                          title="通过"
                        >
                          <Check size={16} />
                        </button>
                        <button
                          onClick={() => handleReject(v.id)}
                          className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded"
                          title="拒绝"
                        >
                          <X size={16} />
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => handleDelete(v.id)}
                      className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded"
                      title="删除"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {volunteers.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-gray-400">
                  暂无数据
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between">
            <span className="text-sm text-gray-500">共 {total} 条记录</span>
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
                {editingVolunteer ? '编辑志愿者' : '添加志愿者'}
              </h3>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">姓名 *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">手机号 *</label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={e => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">所属团队</label>
                  <select
                    value={formData.team}
                    onChange={e => setFormData(prev => ({ ...prev, team: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                  >
                    <option value="">请选择</option>
                    {TEAM_OPTIONS.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">紧急联系人</label>
                  <input
                    type="text"
                    value={formData.emergency_contact}
                    onChange={e => setFormData(prev => ({ ...prev, emergency_contact: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">技能标签</label>
                <div className="flex flex-wrap gap-2">
                  {SKILL_OPTIONS.map(skill => (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => toggleSkill(skill)}
                      className={cn(
                        'px-3 py-1 text-sm rounded-full border transition-colors',
                        formData.skills.includes(skill)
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
                <label className="block text-sm font-medium text-gray-700 mb-2">可服务时间</label>
                <div className="grid grid-cols-4 gap-2">
                  {TIME_SLOT_OPTIONS.map(time => (
                    <button
                      key={time}
                      type="button"
                      onClick={() => toggleTime(time)}
                      className={cn(
                        'px-2 py-1.5 text-sm rounded border transition-colors',
                        formData.available_time.includes(time)
                          ? 'bg-blue-500 text-white border-blue-500'
                          : 'bg-white text-gray-600 border-gray-200 hover:border-blue-300'
                      )}
                    >
                      {time}
                    </button>
                  ))}
                </div>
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
          <div className="bg-white rounded-xl w-full max-w-lg max-h-[90vh] overflow-auto">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-800">志愿者详情</h3>
              <button onClick={() => setShowDetail(null)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center text-2xl font-bold text-red-500">
                  {showDetail.name.charAt(0)}
                </div>
                <div>
                  <h4 className="text-xl font-bold text-gray-800">{showDetail.name}</h4>
                  <p className="text-yellow-500">{renderStars(showDetail.star_level)} ({showDetail.star_level}星)</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">手机号：</span>
                  <span className="text-gray-800">{showDetail.phone}</span>
                </div>
                <div>
                  <span className="text-gray-500">团队：</span>
                  <span className="text-gray-800">{showDetail.team || '-'}</span>
                </div>
                <div>
                  <span className="text-gray-500">累计时长：</span>
                  <span className="text-gray-800 font-medium">{showDetail.total_hours} 小时</span>
                </div>
                <div>
                  <span className="text-gray-500">状态：</span>
                  <span className={cn('px-2 py-0.5 text-xs rounded-full', getStatusColor(showDetail.status, 'volunteer'))}>
                    {getStatusLabel(showDetail.status, 'volunteer')}
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-gray-500">紧急联系人：</span>
                  <span className="text-gray-800">{showDetail.emergency_contact || '-'}</span>
                </div>
              </div>

              <div>
                <p className="text-gray-500 text-sm mb-2">技能标签：</p>
                <div className="flex flex-wrap gap-1">
                  {showDetail.skills.map(s => (
                    <span key={s} className="px-2 py-1 bg-blue-50 text-blue-600 text-sm rounded">
                      {s}
                    </span>
                  ))}
                  {showDetail.skills.length === 0 && <span className="text-gray-400">暂无</span>}
                </div>
              </div>

              <div>
                <p className="text-gray-500 text-sm mb-2">可服务时间：</p>
                <div className="flex flex-wrap gap-1">
                  {showDetail.available_time.map(t => (
                    <span key={t} className="px-2 py-1 bg-green-50 text-green-600 text-sm rounded">
                      {t}
                    </span>
                  ))}
                  {showDetail.available_time.length === 0 && <span className="text-gray-400">暂无</span>}
                </div>
              </div>

              <div className="text-sm text-gray-400">
                注册时间：{showDetail.created_at}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
