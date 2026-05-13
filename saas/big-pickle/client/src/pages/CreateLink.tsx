import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createLink } from '../api';

export default function CreateLink() {
  const navigate = useNavigate();
  const [target_url, setTargetUrl] = useState('');
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const data = await createLink(target_url, title || undefined);
      navigate(`/links/${data.link.id}`);
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="max-w-xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Create Short Link</h1>
      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 space-y-5">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>
        )}
        <div>
          <label htmlFor="url" className="block text-sm font-medium text-gray-700 mb-1">Destination URL *</label>
          <input
            id="url"
            type="text"
            required
            value={target_url}
            onChange={e => setTargetUrl(e.target.value)}
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            placeholder="https://example.com/very/long/url"
          />
        </div>
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">Title (optional)</label>
          <input
            id="title"
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            placeholder="My Link"
          />
        </div>
        <div className="flex gap-3">
          <button type="submit" className="flex-1 py-2.5 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors">
            Create
          </button>
          <button type="button" onClick={() => navigate('/')} className="px-4 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 font-medium transition-colors text-gray-700">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
