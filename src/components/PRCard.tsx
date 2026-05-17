interface PRCardProps {
  pr: {
    id: number;
    number: number;
    title: string;
    authorLogin: string;
    url: string;
    createdAt: string;
    repoName?: string;
    reviewers: { login: string; avatarUrl: string | null }[];
    activityCount: number;
  };
  staleThresholdHours: number;
  onClaim?: (prId: number) => void;
}

function timeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export default function PRCard({ pr, staleThresholdHours, onClaim }: PRCardProps) {
  const created = new Date(pr.createdAt);
  const ageHours = (Date.now() - created.getTime()) / (1000 * 60 * 60);
  const isStale = ageHours > staleThresholdHours;

  return (
    <div className={`pr-card ${isStale ? 'pr-card--stale' : ''}`}>
      <div className="pr-card__header">
        <span className="pr-card__repo">{pr.repoName}</span>
        <span className="pr-card__age">{timeAgo(created)}</span>
      </div>
      <a href={pr.url} target="_blank" rel="noopener noreferrer" className="pr-card__title">
        {pr.title} <span className="pr-card__number">#{pr.number}</span>
      </a>
      <div className="pr-card__meta">
        <span>by {pr.authorLogin}</span>
        {pr.activityCount > 0 && <span>{pr.activityCount} comments</span>}
      </div>
      <div className="pr-card__footer">
        {pr.reviewers.length > 0 ? (
          <div className="pr-card__reviewers">
            <span className="pr-card__status">queued</span>
            {pr.reviewers.map((r) => (
              <span key={r.login} className="pr-card__reviewer">
                {r.avatarUrl && <img src={r.avatarUrl} alt="" width="20" height="20" />}
                {r.login}
              </span>
            ))}
          </div>
        ) : (
          <div className="pr-card__unassigned">
            <span className="pr-card__status pr-card__status--upnext">up next</span>
            {onClaim && (
              <button onClick={() => onClaim(pr.id)} className="pr-card__claim">
                Pick up
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
