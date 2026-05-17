import { useState, useEffect } from 'react';
import '../styles/my-reviews.css';

interface Stats {
  reviewsThisWeek: number;
  reviewsThisMonth: number;
  avgTimeToFirstReviewHours: number | null;
  queuedCount: number;
  recentActivity: {
    prTitle: string;
    prNumber: number;
    prUrl: string;
    type: string;
    timestamp: string;
  }[];
}

export default function ReviewStats() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    fetch('/api/my-stats')
      .then((res) => res.json())
      .then(setStats);
  }, []);

  if (!stats) return <div>Loading your stats...</div>;

  return (
    <div className="review-stats">
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card__value">{stats.queuedCount}</div>
          <div className="stat-card__label">In your queue</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__value">{stats.reviewsThisWeek}</div>
          <div className="stat-card__label">Reviews this week</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__value">{stats.reviewsThisMonth}</div>
          <div className="stat-card__label">Reviews this month</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__value">
            {stats.avgTimeToFirstReviewHours !== null
              ? `${stats.avgTimeToFirstReviewHours.toFixed(1)}h`
              : '—'}
          </div>
          <div className="stat-card__label">Avg. time to review</div>
        </div>
      </div>

      <h2>Recent activity</h2>
      {stats.recentActivity.length === 0 ? (
        <p className="no-activity">No review activity yet.</p>
      ) : (
        <ul className="activity-list">
          {stats.recentActivity.map((item, i) => (
            <li key={i}>
              <span className="activity-type">{item.type}</span>
              <a href={item.prUrl} target="_blank" rel="noopener noreferrer">
                {item.prTitle} #{item.prNumber}
              </a>
              <span className="activity-time">
                {new Date(item.timestamp).toLocaleDateString()}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
