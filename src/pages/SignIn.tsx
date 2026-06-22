import { useEffect, useState } from 'react'
import { Clock, LogIn, LogOut, Edit3, User, Search } from 'lucide-react'
import api from '@/lib/api'
import { getServiceTypeColor } from '@/lib/constants'
import { cn } from '@/lib/utils'

interface Project {
  id: number
  name: string
  service_type: string
  date: string
  start_time: string
  end_time: string
  sign_in_code: string | null
  status: string
}

interface SignInRecord {
  id: number
  volunteer_id: number
  project_id: number
  sign_in_time: string | null
  sign_out_time: string | null
  actual_hours: number
  is_late: number
  is_early_leave: number
  remark: string
  manager_remark: string
  name: string
  phone: string
  team: string
  group_name?: string
  position?: string
}

export default function SignIn() {
  const [projects, setProjects] = useState<Project[]>([])
  const [selectedProject, setSelectedProject] = useState<Project | null>(null)
  const [signInRecords, setSignInRecords] = useState<SignInRecord[]>([])
  const [volunteerId, setVolunteerId] = useState('')
  const [signInCode, setSignInCode] = useState('')
  const [signOutRemark, setSignOutRemark] = useState('')
  const [editingRecord, setEditingRecord] = useState<SignInRecord | null>(null)
  const [editForm, setEditForm] = useState({ sign_in_time: '', sign_out_time: '', actual_hours: 0, manager_remark: '' })
  const [activeTab, setActiveTab] = useState<'signin' | 'records'>('signin')
  const [keyword, setKeyword] = useState('')

  useEffect(() => {
    loadProjects()
  }, [])

  useEffect(() => {
    if (selectedProject && activeTab === 'records') {
      loadSignInRecords()
    }
  }, [selectedProject, activeTab])

  const loadProjects = async () => {
    const res = await api.get('/projects?status=ongoing&pageSize=50')
    if (res.success) {
      setProjects(res.data as Project[])
      if ((res.data as Project[]).length > 0) {
        setSelectedProject((res.data as Project[])[0])
      }
    }
    // Also load recruiting in case no ongoing
    if ((res.data as Project[]).length === 0) {
      const res2 = await api.get('/projects?status=recruiting&pageSize=10')
      if (res2.success && (res2.data as Project[]).length > 0) {
        setProjects(res2.data as Project[])
        setSelectedProject((res2.data as Project[])[0])
      }
    }
  }

  const loadSignInRecords = async () => {
    if (!selectedProject) return
    const res = await api.get(`/signins/project/${selectedProject.id}`)
    if (res.success) {
      setSignInRecords(res.data as SignInRecord[])
    }
  }

  const handleSignIn = async () => {
    if (!selectedProject || !volunteerId || !signInCode) {
      alert('请填写志愿者ID和签到码')
      return
    }
    const res = await api.post('/signins/sign-in', {
      volunteer_id: Number(volunteerId),
      project_id: selectedProject.id,
      sign_in_code: signInCode,
    })
    if (res.success) {
      const data = res.data as any
      alert(`签到成功！${data.is_late ? '（迟到）' : ''}`)
      setVolunteerId('')
      setSignInCode('')
      if (activeTab === 'records') loadSignInRecords()
    } else {
      alert(res.error || '签到失败')
    }
  }

  const handleSignOut = async (record: SignInRecord) => {
    const remark = prompt('签退备注（可选）：', '')
    if (remark === null) return
    const res = await api.post('/signins/sign-out', {
      volunteer_id: record.volunteer_id,
      project_id: record.project_id,
      remark: remark,
    })
    if (res.success) {
      alert(`签退成功！服务时长：${(res.data as any).actual_hours}小时`)
      loadSignInRecords()
    } else {
      alert(res.error || '签退失败')
    }
  }

  const openEdit = (record: SignInRecord) => {
    setEditingRecord(record)
    setEditForm({
      sign_in_time: record.sign_in_time || '',
      sign_out_time: record.sign_out_time || '',
      actual_hours: record.actual_hours,
      manager_remark: record.manager_remark || '',
    })
  }

  const saveEdit = async () => {
    if (!editingRecord) return
    const res = await api.put(`/signins/${editingRecord.id}`, editForm)
    if (res.success) {
      alert('修改成功')
      setEditingRecord(null)
      loadSignInRecords()
    } else {
      alert(res.error || '修改失败')
    }
  }

  const stats = {
    total: signInRecords.length,
    signedIn: signInRecords.filter(r => r.sign_in_time).length,
    signedOut: signInRecords.filter(r => r.sign_out_time).length,
    late: signInRecords.filter(r => r.is_late).length,
    early: signInRecords.filter(r => r.is_early_leave).length,
    totalHours: signInRecords.reduce((sum, r) => sum + r.actual_hours, 0),
  }

  const filteredRecords = signInRecords.filter(r =>
    !keyword || r.name.includes(keyword) || r.phone.includes(keyword)
  )

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="border-b border-gray-100">
          <div className="flex">
            <button
              onClick={() => setActiveTab('signin')}
              className={cn(
                'px-6 py-3 text-sm font-medium border-b-2 transition-colors',
                activeTab === 'signin'
                  ? 'border-red-500 text-red-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              )}
            >
              签到签退
            </button>
            <button
              onClick={() => setActiveTab('records')}
              className={cn(
                'px-6 py-3 text-sm font-medium border-b-2 transition-colors',
                activeTab === 'records'
                  ? 'border-red-500 text-red-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              )}
            >
              签到记录
            </button>
          </div>
        </div>

        <div className="p-4 border-b border-gray-100">
          <div className="flex items-center gap-4">
            <label className="text-sm text-gray-600 whitespace-nowrap">选择项目：</label>
            <select
              value={selectedProject?.id || ''}
              onChange={e => {
                const p = projects.find(p => p.id === Number(e.target.value))
                setSelectedProject(p || null)
              }}
              className="flex-1 max-w-md px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
            >
              <option value="">请选择项目</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name} ({p.date})</option>
              ))}
            </select>
          </div>
        </div>

        {activeTab === 'signin' && (
          <div className="p-6">
            {selectedProject ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-xl">
                    <h3 className="text-lg font-semibold text-blue-800 flex items-center gap-2 mb-4">
                      <LogIn size={20} />
                      签到
                    </h3>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-sm text-blue-700 mb-1">志愿者ID</label>
                        <input
                          type="number"
                          value={volunteerId}
                          onChange={e => setVolunteerId(e.target.value)}
                          placeholder="请输入志愿者ID"
                          className="w-full px-4 py-2.5 border border-blue-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm text-blue-700 mb-1">签到码</label>
                        <input
                          type="text"
                          value={signInCode}
                          onChange={e => setSignInCode(e.target.value)}
                          placeholder="请输入6位签到码"
                          maxLength={6}
                          className="w-full px-4 py-2.5 border border-blue-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 font-mono text-xl tracking-widest"
                        />
                      </div>
                      <button
                        onClick={handleSignIn}
                        className="w-full py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 font-medium transition-colors"
                      >
                        签到
                      </button>
                    </div>
                  </div>

                  {selectedProject.sign_in_code && (
                    <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                      <p className="text-sm text-yellow-800 mb-1">本项目签到码</p>
                      <p className="font-mono text-3xl font-bold text-yellow-600 tracking-widest">
                        {selectedProject.sign_in_code}
                      </p>
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  <div className="bg-gradient-to-br from-green-50 to-green-100 p-6 rounded-xl">
                    <h3 className="text-lg font-semibold text-green-800 flex items-center gap-2 mb-4">
                      <LogOut size={20} />
                      签退
                    </h3>
                    <div className="text-sm text-green-700 mb-4">
                      选择下方已签到的志愿者进行签退操作
                    </div>
                    <div className="space-y-2 max-h-64 overflow-auto">
                      {signInRecords.filter(r => r.sign_in_time && !r.sign_out_time).map(r => (
                        <div
                          key={r.id}
                          className="flex items-center justify-between p-3 bg-white/70 rounded-lg"
                        >
                          <div>
                            <p className="font-medium text-gray-800">{r.name}</p>
                            <p className="text-xs text-gray-500">
                              签到：{r.sign_in_time?.split(' ')[1]}
                              {r.is_late && <span className="text-red-500 ml-1">（迟到）</span>}
                            </p>
                          </div>
                          <button
                            onClick={() => handleSignOut(r)}
                            className="px-3 py-1.5 text-sm bg-green-500 text-white rounded-lg hover:bg-green-600"
                          >
                            签退
                          </button>
                        </div>
                      ))}
                      {signInRecords.filter(r => r.sign_in_time && !r.sign_out_time).length === 0 && (
                        <p className="text-center text-gray-400 py-8">暂无待签退人员</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-gray-400">
                请先选择一个进行中的项目
              </div>
            )}
          </div>
        )}

        {activeTab === 'records' && selectedProject && (
          <div className="p-4">
            <div className="grid grid-cols-2 md:grid-cols-6 gap-3 mb-4">
              <div className="bg-gray-50 p-3 rounded-lg text-center">
                <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
                <p className="text-xs text-gray-500">总人数</p>
              </div>
              <div className="bg-blue-50 p-3 rounded-lg text-center">
                <p className="text-2xl font-bold text-blue-600">{stats.signedIn}</p>
                <p className="text-xs text-blue-500">已签到</p>
              </div>
              <div className="bg-green-50 p-3 rounded-lg text-center">
                <p className="text-2xl font-bold text-green-600">{stats.signedOut}</p>
                <p className="text-xs text-green-500">已签退</p>
              </div>
              <div className="bg-orange-50 p-3 rounded-lg text-center">
                <p className="text-2xl font-bold text-orange-600">{stats.late}</p>
                <p className="text-xs text-orange-500">迟到</p>
              </div>
              <div className="bg-yellow-50 p-3 rounded-lg text-center">
                <p className="text-2xl font-bold text-yellow-600">{stats.early}</p>
                <p className="text-xs text-yellow-500">早退</p>
              </div>
              <div className="bg-purple-50 p-3 rounded-lg text-center">
                <p className="text-2xl font-bold text-purple-600">{stats.totalHours.toFixed(1)}h</p>
                <p className="text-xs text-purple-500">总时长</p>
              </div>
            </div>

            <div className="mb-4">
              <div className="relative max-w-xs">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                <input
                  type="text"
                  placeholder="搜索姓名或手机号..."
                  value={keyword}
                  onChange={e => setKeyword(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-medium text-gray-600">志愿者</th>
                    <th className="px-4 py-2.5 text-left font-medium text-gray-600">分组/岗位</th>
                    <th className="px-4 py-2.5 text-center font-medium text-gray-600">签到时间</th>
                    <th className="px-4 py-2.5 text-center font-medium text-gray-600">签退时间</th>
                    <th className="px-4 py-2.5 text-center font-medium text-gray-600">实际时长</th>
                    <th className="px-4 py-2.5 text-center font-medium text-gray-600">状态</th>
                    <th className="px-4 py-2.5 text-center font-medium text-gray-600">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredRecords.map(r => (
                    <tr key={r.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
                            <User size={16} className="text-gray-400" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-800">{r.name}</p>
                            <p className="text-xs text-gray-500">{r.phone}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {r.group_name && <span className="text-xs text-purple-600">{r.group_name}</span>}
                        {r.position && <span className="text-xs text-green-600 ml-1">/ {r.position}</span>}
                        {!r.group_name && !r.position && <span className="text-gray-400">-</span>}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {r.sign_in_time ? (
                          <div>
                            <p className="text-gray-700">{r.sign_in_time.split(' ')[1]}</p>
                            {r.is_late && <span className="text-xs text-red-500">迟到</span>}
                          </div>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {r.sign_out_time ? (
                          <div>
                            <p className="text-gray-700">{r.sign_out_time.split(' ')[1]}</p>
                            {r.is_early_leave && <span className="text-xs text-yellow-600">早退</span>}
                          </div>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center font-medium text-gray-800">
                        {r.actual_hours > 0 ? `${r.actual_hours}h` : '-'}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {r.sign_out_time ? (
                          <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">
                            已完成
                          </span>
                        ) : r.sign_in_time ? (
                          <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full">
                            服务中
                          </span>
                        ) : (
                          <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                            未签到
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => openEdit(r)}
                          className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded"
                          title="手工修正"
                        >
                          <Edit3 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredRecords.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center text-gray-400">
                        暂无签到记录
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {editingRecord && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-md">
            <div className="p-5 border-b border-gray-100">
              <h3 className="text-lg font-semibold text-gray-800">手工修正 - {editingRecord.name}</h3>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">签到时间</label>
                <input
                  type="datetime-local"
                  value={editForm.sign_in_time?.replace(' ', 'T').substring(0, 16) || ''}
                  onChange={e => setEditForm(prev => ({ ...prev, sign_in_time: e.target.value.replace('T', ' ') + ':00' }))}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">签退时间</label>
                <input
                  type="datetime-local"
                  value={editForm.sign_out_time?.replace(' ', 'T').substring(0, 16) || ''}
                  onChange={e => setEditForm(prev => ({ ...prev, sign_out_time: e.target.value.replace('T', ' ') + ':00' }))}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">实际时长（小时）</label>
                <input
                  type="number"
                  step="0.1"
                  value={editForm.actual_hours}
                  onChange={e => setEditForm(prev => ({ ...prev, actual_hours: Number(e.target.value) }))}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">修正原因</label>
                <textarea
                  value={editForm.manager_remark}
                  onChange={e => setEditForm(prev => ({ ...prev, manager_remark: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 min-h-20 resize-none"
                  placeholder="请填写修正原因"
                />
              </div>
            </div>
            <div className="p-5 border-t border-gray-100 flex justify-end gap-3">
              <button
                onClick={() => setEditingRecord(null)}
                className="px-4 py-2 text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50"
              >
                取消
              </button>
              <button
                onClick={saveEdit}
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
