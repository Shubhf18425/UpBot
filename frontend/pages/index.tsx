import { useState, useEffect } from 'react';
import Head from 'next/head';

type Status = {
  url: string;
  status_code: number | null;
  response_time: number | null;
  timestamp: string | null;
};

export default function Home() {
  const [urls, setUrls] = useState<Status[]>([]);
  const [newUrl, setNewUrl] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchStatus = async () => {
    try {
      const res = await fetch('http://localhost:3001/api/status');
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      const data = (await res.json()) as Status[];
      setUrls(data);
    } catch (e) {
      console.error('Failed to fetch status:', e);
    }
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  const addUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUrl.trim()) return;
    
    setIsSubmitting(true);
    try {
      const res = await fetch('http://localhost:3001/api/urls', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: newUrl.trim() }),
      });
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      setAnnouncement(`Successfully registered ${newUrl}`);
      setNewUrl('');
      await fetchStatus();
    } catch (e) {
      console.error('Failed to add URL:', e);
      setAnnouncement(`Failed to register ${newUrl}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 transition-colors duration-200">
      <Head>
        <title>Uptime Monitor</title>
      </Head>

      <main className="max-w-4xl mx-auto p-4 sm:p-8">
        <header className="flex items-center justify-between mb-8 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight">Uptime Monitor</h1>
          </div>
          <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
            Live updates every 5s
          </span>
        </header>

        {/* Accessibility Announcement Region */}
        <div className="sr-only" aria-live="polite" role="status">
          {announcement}
        </div>

        {/* Add URL Form */}
        <section className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 mb-8" aria-labelledby="form-title">
          <h2 id="form-title" className="text-lg font-semibold mb-4">Monitor a New Endpoint</h2>
          <form onSubmit={addUrl} className="flex flex-col sm:flex-row gap-3">
            <div className="flex-grow">
              <label htmlFor="url-input" className="sr-only">URL to monitor</label>
              <input
                id="url-input"
                type="url"
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all outline-none"
                placeholder="https://example.com"
                required
              />
            </div>
            <button 
              type="submit" 
              disabled={isSubmitting}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:bg-blue-400 text-white font-medium rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all cursor-pointer flex items-center justify-center min-w-[120px]"
            >
              {isSubmitting ? 'Adding...' : 'Add URL'}
            </button>
          </form>
        </section>

        {/* Dashboard Status Table */}
        <section className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden" aria-labelledby="status-title">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700">
            <h2 id="status-title" className="text-lg font-semibold">Monitored Endpoints</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-700/50 text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase tracking-wider">
                  <th scope="col" className="px-6 py-4">URL</th>
                  <th scope="col" className="px-6 py-4">Status</th>
                  <th scope="col" className="px-6 py-4">Response Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {urls.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-6 py-10 text-center text-slate-500 dark:text-slate-400">
                      No URLs added yet. Monitor your first endpoint above!
                    </td>
                  </tr>
                ) : (
                  urls.map((u) => (
                    <tr key={u.url} className="hover:bg-slate-50/50 dark:hover:bg-slate-700/20 transition-colors">
                      <td className="px-6 py-4 font-mono text-sm break-all">
                        {u.url}
                      </td>
                      <td className="px-6 py-4">
                        {u.status_code === null ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-200">
                            <svg className="animate-spin -ml-1 mr-1.5 h-3.5 w-3.5 text-slate-500" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                            Checking...
                          </span>
                        ) : u.status_code === 200 ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300">
                            <span className="h-1.5 w-1.5 mr-1.5 rounded-full bg-emerald-500"></span>
                            Up
                          </span>
                        ) : u.status_code === 0 ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-300">
                            <span className="h-1.5 w-1.5 mr-1.5 rounded-full bg-rose-500"></span>
                            Down (Network Error)
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
                            <span className="h-1.5 w-1.5 mr-1.5 rounded-full bg-amber-500"></span>
                            Down ({u.status_code})
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-slate-500 dark:text-slate-400">
                        {u.response_time === null ? (
                          <span className="text-slate-400 dark:text-slate-600">—</span>
                        ) : (
                          <span>{u.response_time}ms</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
