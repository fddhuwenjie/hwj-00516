import { useEffect, useState } from 'react'
import { Award, Star, Trophy, Medal, FileText, Eye } from 'lucide-react'
import api from '@/lib/api'
import { renderStars } from '@/lib/constants'

interface Certificate {
  id: number
  volunteer_id: number
  project_id: number | null
  certificate_no: string
  hours: number
  issued_at: string
  volunteer_name: string
  project_name: string | null
  star_level: number
}

interface Volunteer {
  id: number
  name: string
  total_hours: number
  star_level: number
  team: string
}

const starThresholds = [0, 50, 150, 250, 400]

export default function Certificates() {
  const [certificates, setCertificates] = useState<Certificate[]>([])
  const [topVolunteers, setTopVolunteers] = useState<Volunteer[]>([])
  const [starDistribution, setStarDistribution] = useState<any[]>([])
  const [activeTab, setActiveTab] = useState<'certificates' | 'ranking'>('certificates')
  const [selectedCert, setSelectedCert] = useState<Certificate | null>(null)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    const [certs, ranks, stars] = await Promise.all([
      api.get('/certificates'),
      api.get('/volunteers/ranking/hours'),
      api.get('/statistics/star-distribution'),
    ])
    if (certs.success) setCertificates(certs.data as Certificate[])
    if (ranks.success) setTopVolunteers(ranks.data as Volunteer[])
    if (stars.success) setStarDistribution(stars.data as any[])
  }

  const generateProjectCert = async () => {
    const projectId = prompt('请输入项目ID：')
    if (!projectId) return
    const volunteerId = prompt('请输入志愿者ID：')
    if (!volunteerId) return

    const res = await api.post(`/certificates/project/${projectId}/volunteer/${volunteerId}`, {})
    if (res.success) {
      alert(`证书生成成功！证书编号：${(res.data as any).certificate_no}`)
      loadData()
    } else {
      alert(res.error || '生成失败')
    }
  }

  const generateCumulativeCert = async () => {
    const volunteerId = prompt('请输入志愿者ID：')
    if (!volunteerId) return

    const res = await api.post(`/certificates/volunteer/${volunteerId}/cumulative`, {})
    if (res.success) {
      alert(`证书生成成功！证书编号：${(res.data as any).certificate_no}`)
      loadData()
    } else {
      alert(res.error || '生成失败')
    }
  }

  const viewCertificate = (cert: Certificate) => {
    window.open(`/api/certificates/${cert.id}/html`, '_blank')
  }

  const nextThreshold = (hours: number) => {
    for (const t of starThresholds) {
      if (hours < t) return t
    }
    return null
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        {[1, 2, 3, 4, 5].map(level => {
          const count = starDistribution.find(s => s.star_level === level)?.count || 0
          return (
            <div key={level} className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center">
              <div className="text-yellow-500 text-2xl mb-2">
                {'★'.repeat(level)}{'☆'.repeat(5 - level)}
              </div>
              <p className="text-2xl font-bold text-gray-800">{count}</p>
              <p className="text-sm text-gray-500">{level}星志愿者</p>
              <p className="text-xs text-gray-400 mt-1">
                {level === 1 ? '0-49小时' : `${starThresholds[level - 1]}小时以上`}
              </p>
            </div>
          )
        })}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="border-b border-gray-100">
          <div className="flex">
            <button
              onClick={() => setActiveTab('certificates')}
              className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'certificates'
                  ? 'border-red-500 text-red-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <FileText size={16} className="inline mr-2" />
              证书管理
            </button>
            <button
              onClick={() => setActiveTab('ranking')}
              className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'ranking'
                  ? 'border-red-500 text-red-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <Trophy size={16} className="inline mr-2" />
              优秀志愿者榜单
            </button>
          </div>
        </div>

        {activeTab === 'certificates' && (
          <div className="p-4">
            <div className="flex gap-3 mb-4">
              <button
                onClick={generateProjectCert}
                className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 text-sm"
              >
                <Award size={16} />
                生成项目证书
              </button>
              <button
                onClick={generateCumulativeCert}
                className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 text-sm"
              >
                <Medal size={16} />
                生成累计时长证书
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-medium text-gray-600">证书编号</th>
                    <th className="px-4 py-2.5 text-left font-medium text-gray-600">志愿者</th>
                    <th className="px-4 py-2.5 text-left font-medium text-gray-600">项目/类型</th>
                    <th className="px-4 py-2.5 text-center font-medium text-gray-600">服务时长</th>
                    <th className="px-4 py-2.5 text-center font-medium text-gray-600">颁发时间</th>
                    <th className="px-4 py-2.5 text-center font-medium text-gray-600">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {certificates.map(cert => (
                    <tr key={cert.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-gray-600">{cert.certificate_no}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="text-gray-800">{cert.volunteer_name}</span>
                          <span className="text-yellow-500 text-xs">
                            {'★'.repeat(cert.star_level)}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {cert.project_name || '累计服务'}
                      </td>
                      <td className="px-4 py-3 text-center font-medium text-gray-800">
                        {cert.hours} 小时
                      </td>
                      <td className="px-4 py-3 text-center text-gray-500">
                        {cert.issued_at?.split(' ')[0]}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => viewCertificate(cert)}
                          className="p-1.5 text-blue-500 hover:bg-blue-50 rounded inline-flex items-center gap-1 text-sm"
                        >
                          <Eye size={14} />
                          查看
                        </button>
                      </td>
                    </tr>
                  ))}
                  {certificates.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-12 text-center text-gray-400">
                        暂无证书
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'ranking' && (
          <div className="p-4">
            <div className="max-w-2xl mx-auto">
              {topVolunteers.slice(0, 10).map((v, idx) => (
                <div
                  key={v.id}
                  className={`flex items-center gap-4 p-4 rounded-xl mb-3 ${
                    idx < 3
                      ? 'bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-100'
                      : 'bg-gray-50'
                  }`}
                >
                  <div
                    className={`w-10 h-10 flex items-center justify-center rounded-full font-bold text-lg ${
                      idx === 0
                        ? 'bg-yellow-400 text-white'
                        : idx === 1
                        ? 'bg-gray-300 text-gray-700'
                        : idx === 2
                        ? 'bg-orange-400 text-white'
                        : 'bg-gray-200 text-gray-600'
                    }`}
                  >
                    {idx + 1}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-gray-800">{v.name}</span>
                      {idx < 3 && <Trophy size={16} className={idx === 0 ? 'text-yellow-500' : idx === 1 ? 'text-gray-400' : 'text-orange-400'} />}
                    </div>
                    <p className="text-sm text-gray-500">{v.team}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-bold text-gray-800">{v.total_hours}h</p>
                    <p className="text-yellow-500">{renderStars(v.star_level)}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-8 p-4 bg-blue-50 rounded-xl">
              <h4 className="font-medium text-blue-800 mb-2 flex items-center gap-2">
                <Star size={18} />
                星级升级规则
              </h4>
              <div className="grid grid-cols-5 gap-2 text-sm">
                {[
                  { level: 1, hours: '0-49小时', desc: '初始星级' },
                  { level: 2, hours: '50-149小时', desc: '一星级' },
                  { level: 3, hours: '150-249小时', desc: '二星级' },
                  { level: 4, hours: '250-399小时', desc: '三星级' },
                  { level: 5, hours: '400+小时', desc: '四星级' },
                ].map(item => (
                  <div key={item.level} className="text-center">
                    <p className="text-yellow-500 text-lg">{'★'.repeat(item.level)}</p>
                    <p className="text-blue-700 font-medium">{item.hours}</p>
                    <p className="text-blue-500 text-xs">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
