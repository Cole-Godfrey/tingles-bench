import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, BarChart3, Copy, Trash2, Check } from 'lucide-react';
import { getLinks, deleteLink } from '../api';

interface Link {
  id: string;
  short_code: string;
  target_url: string;
  title: string;
  created_at: string;
  click_count: number;
}

export default function Dashboard() {
  const [links, setLinks] = useState<Link[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadLinks = async () => {
    try {
      const data = await getLinks();
      setLinks(data.links);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadLinks(); }, []);

  const handleCopy = (code: string, id: string) => {
    const shortUrl = `${window.location.origin}/${code}`;
    navigator.clipboard.writeText(shortUrl);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this link? All click data will be lost.')) return;
    try {
      await deleteLink(id);
      setLinks(links.filter(l => l.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  const totalClicks = links.reduce((sum, l) => sum + l.click_count, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Your Links</h1>
          <p className="text-gray-600 mt-1">{links.length} links · {totalClicks} total clicks</p>
        </div>
        <Link
          to="/create"
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
        >
          Create Link
        </Link>
      </div>

      {links.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-xl border border-gray-200">
          <span className="text-4xl">🥒</span>
          <h2 className="mt-4 text-lg font-semibold text-gray-900">No links yet</h2>
          <p className="mt-1 text-gray-600">Create your first shortened URL</p>
          <Link
            to="/create"
            className="mt-4 inline-block px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
          >
            Create your first link
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {links.map(link => (
            <div key={link.id} className="bg-white rounded-xl border border-gray-200 p-5 hover:border-gray-300 transition-colors">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <Link to={`/links/${link.id}`} className="text-lg font-semibold text-gray-900 hover:text-blue-600 transition-colors">
                    {link.title || link.target_url}
                  </Link>
                  <div className="mt-1 flex items-center gap-3 flex-wrap">
                    <a
                      href={`/${link.short_code}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:text-blue-700 font-mono text-sm flex items-center gap-1"
                    >
                      {window.location.origin}/{link.short_code}
                      <ExternalLink size={12} />
                    </a>
                    <span className="text-gray-400">→</span>
                    <span className="text-gray-500 text-sm truncate max-w-md">{link.target_url}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    to={`/links/${link.id}`}
                    className="p-2 text-gray-400 hover:text-blue-600 transition-colors"
                    title="View analytics"
                  >
                    <BarChart3 size={18} />
                  </Link>
                  <button
                    onClick={() => handleCopy(link.short_code, link.id)}
                    className="p-2 text-gray-400 hover:text-green-600 transition-colors"
                    title="Copy short URL"
                  >
                    {copiedId === link.id ? <Check size={18} className="text-green-600" /> : <Copy size={18} />}
                  </button>
                  <button
                    onClick={() => handleDelete(link.id)}
                    className="p-2 text-gray-400 hover:text-red-600 transition-colors"
                    title="Delete link"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-4 text-sm text-gray-500">
                <span className="flex items-center gap-1">
                  <BarChart3 size={14} />
                  {link.click_count} clicks
                </span>
                <span>Created {new Date(link.created_at).toLocaleDateString()}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
