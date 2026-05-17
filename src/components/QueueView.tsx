import { useState, useEffect, useCallback } from 'react';
import PRCard from './PRCard';
import '../styles/queue.css';

interface PR {
  id: number;
  githubId: number;
  repoId: number;
  number: number;
  title: string;
  authorLogin: string;
  url: string;
  state: string;
  draft: boolean;
  createdAt: string;
  updatedAt: string;
  repoName?: string;
  reviewers: { login: string; avatarUrl: string | null }[];
  activityCount: number;
}

interface QueueViewProps {
  staleThresholdHours: number;
}

export default function QueueView({ staleThresholdHours }: QueueViewProps) {
  const [prs, setPrs] = useState<PR[]>([]);
  const [filter, setFilter] = useState({ repo: '', assignee: '' });
  const [loading, setLoading] = useState(true);

  const fetchPRs = useCallback(async () => {
    const res = await fetch('/api/prs');
    if (res.ok) {
      const data = await res.json();
      setPrs(data);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchPRs();

    const eventSource = new EventSource('/api/events');
    eventSource.addEventListener('pr-new', () => fetchPRs());
    eventSource.addEventListener('pr-updated', () => fetchPRs());
    eventSource.addEventListener('assignment-new', () => fetchPRs());
    eventSource.addEventListener('review-activity', () => fetchPRs());
    eventSource.addEventListener('poll-complete', () => fetchPRs());

    eventSource.onerror = () => {
      eventSource.close();
      const fallback = setInterval(fetchPRs, 30000);
      return () => clearInterval(fallback);
    };

    return () => eventSource.close();
  }, [fetchPRs]);

  const handleClaim = async (prId: number) => {
    const res = await fetch('/api/assignments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prId }),
    });
    if (res.ok) fetchPRs();
  };

  const repos = [...new Set(prs.map((pr) => pr.repoName).filter(Boolean))];
  const filtered = prs.filter((pr) => {
    if (filter.repo && pr.repoName !== filter.repo) return false;
    if (filter.assignee === 'unassigned' && pr.reviewers.length > 0) return false;
    if (filter.assignee && filter.assignee !== 'unassigned' &&
        !pr.reviewers.some((r) => r.login === filter.assignee)) return false;
    return true;
  });

  if (loading) return <div className="queue-loading">Loading queue...</div>;

  return (
    <div className="queue-view">
      <div className="queue-filters">
        <select
          value={filter.repo}
          onChange={(e) => setFilter((f) => ({ ...f, repo: e.target.value }))}
        >
          <option value="">All repos</option>
          {repos.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <select
          value={filter.assignee}
          onChange={(e) => setFilter((f) => ({ ...f, assignee: e.target.value }))}
        >
          <option value="">All reviewers</option>
          <option value="unassigned">Up next (unassigned)</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="queue-empty">
          <h2>Queue empty</h2>
          <p>No open PRs waiting for review.</p>
        </div>
      ) : (
        <div className="queue-list">
          {filtered.map((pr) => (
            <PRCard
              key={pr.id}
              pr={pr}
              staleThresholdHours={staleThresholdHours}
              onClaim={handleClaim}
            />
          ))}
        </div>
      )}
    </div>
  );
}
