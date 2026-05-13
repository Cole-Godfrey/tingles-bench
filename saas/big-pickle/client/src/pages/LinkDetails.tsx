import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Copy, Check } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { getLink } from '../api';

interface Analytics {
  totalClicks: number;
  clicksByDate: { date: string; count: number }[];
  clicksByBrowser: { browser: string; count: number }[];
  clicksByOS: { os: string; count: number }[];
  clicksByReferrer: { referrer: string; count: number }[];
  recentClicks: any[];
}

interface LinkData {
  id: string;
  short_code: string;
  target_url: string;
  title: string;
  created_at: string;
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function LinkDetails() {
  const { id } = useParams();
  const [link, setLink] = useState<LinkData | null>(null);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!id) return;
    getLink(id)
      .then(data => {
        setLink(data.link);
        setAnalytics(data.analytics);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  const handleCopy = () => {
    if (!link) return;
    navigator.clipboard.writeText(`${window.location.origin}/${link.short_code}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!link) {
    return (
      <div className="text-center py-20">
        <h2 className="text-lg font-semibold">Link not found</h2>
        <Link to="/" className="text-blue-600 hover:text-blue-700 mt-2 inline-block">Back to dashboard</Link>
      </div>
    );
  }

  const totalClicks = analytics?.totalClicks || 0;

  return (
    <div className="space-y-6">
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900">
        <ArrowLeft size={16} />
        Back to links
      </Link>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold text-gray-900">{link.title || 'Untitled'}</h1>
            <div className="mt-2 flex items-center gap-2 flex-wrap">
              <a
                href={`/${link.short_code}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:text-blue-700 font-mono text-lg flex items-center gap-1"
              >
                {window.location.origin}/{link.short_code}
                <ExternalLink size={14} />
              </a>
              <button
                onClick={handleCopy}
                className="p-1.5 text-gray-400 hover:text-green-600 transition-colors"
                title="Copy short URL"
              >
                {copied ? <Check size={16} className="text-green-600" /> : <Copy size={16} />}
              </button>
            </div>
            <p className="mt-1 text-gray-500 text-sm truncate">{link.target_url}</p>
          </div>
        </div>
        <div className="mt-4 flex items-center gap-6 text-sm text-gray-500">
          <span>Created {new Date(link.created_at).toLocaleDateString()}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-6 text-center">
          <p className="text-3xl font-bold text-gray-900">{totalClicks}</p>
          <p className="text-sm text-gray-600 mt-1">Total Clicks</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-6 text-center">
          <p className="text-3xl font-bold text-gray-900">
            {analytics?.clicksByBrowser.length || 0}
          </p>
          <p className="text-sm text-gray-600 mt-1">Browsers</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-6 text-center">
          <p className="text-3xl font-bold text-gray-900">
            {analytics?.clicksByOS.length || 0}
          </p>
          <p className="text-sm text-gray-600 mt-1">Platforms</p>
        </div>
      </div>

      {totalClicks > 0 && (
        <>
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Clicks Over Time</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={(analytics?.clicksByDate || []).slice().reverse()}>
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Browsers</h2>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={analytics?.clicksByBrowser || []} dataKey="count" nameKey="browser" cx="50%" cy="50%" outerRadius={70} label={({ browser, percent }) => `${browser} ${(percent * 100).toFixed(0)}%`}>
                      {(analytics?.clicksByBrowser || []).map((_, idx) => (
                        <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Platforms</h2>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={analytics?.clicksByOS || []} dataKey="count" nameKey="os" cx="50%" cy="50%" outerRadius={70} label={({ os, percent }) => `${os} ${(percent * 100).toFixed(0)}%`}>
                      {(analytics?.clicksByOS || []).map((_, idx) => (
                        <Cell key={idx} fill={COLORS[(idx + 2) % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Top Referrers</h2>
            {analytics?.clicksByReferrer && analytics.clicksByReferrer.length > 0 ? (
              <div className="space-y-2">
                {analytics.clicksByReferrer.map((ref: any, idx: number) => (
                  <div key={idx} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                    <span className="text-sm text-gray-700 truncate">{ref.referrer || 'Direct'}</span>
                    <span className="text-sm font-medium text-gray-900">{ref.count} clicks</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500">No referrer data yet</p>
            )}
          </div>
        </>
      )}

      {totalClicks === 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <span className="text-4xl">📊</span>
          <h2 className="mt-4 text-lg font-semibold text-gray-900">No clicks yet</h2>
          <p className="mt-1 text-gray-600">
            Share your link to start collecting analytics
          </p>
          <button
            onClick={handleCopy}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
          >
            <Copy size={16} />
            {copied ? 'Copied!' : 'Copy short URL'}
          </button>
        </div>
      )}
    </div>
  );
}
