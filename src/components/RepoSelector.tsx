interface Repo {
  id: number;
  name: string;
  orgId: number;
  enabled: boolean;
}

interface RepoSelectorProps {
  repos: Repo[];
  onToggle: (repoId: number, enabled: boolean) => void;
}

export default function RepoSelector({ repos, onToggle }: RepoSelectorProps) {
  return (
    <div className="repo-selector">
      {repos.map((repo) => (
        <label key={repo.id} className="repo-toggle">
          <input
            type="checkbox"
            checked={repo.enabled}
            onChange={(e) => onToggle(repo.id, e.target.checked)}
          />
          <span>{repo.name}</span>
        </label>
      ))}
    </div>
  );
}
