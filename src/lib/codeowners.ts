export interface CodeownersRule {
  pattern: string;
  owners: string[];
}

export function parseCodeowners(content: string): CodeownersRule[] {
  const rules: CodeownersRule[] = [];
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const [pattern, ...owners] = trimmed.split(/\s+/);
    if (pattern && owners.length > 0) {
      rules.push({ pattern, owners });
    }
  }
  return rules;
}

function matchesPattern(pattern: string, filePath: string): boolean {
  if (pattern === '*') return true;

  // Directory pattern: /src/api/ matches src/api/anything
  if (pattern.endsWith('/')) {
    const dir = pattern.startsWith('/') ? pattern.slice(1) : pattern;
    return filePath.startsWith(dir);
  }

  // Extension pattern: *.tsx matches any .tsx file
  if (pattern.startsWith('*.')) {
    return filePath.endsWith(pattern.slice(1));
  }

  // Exact path match
  const normalized = pattern.startsWith('/') ? pattern.slice(1) : pattern;
  return filePath === normalized || filePath.startsWith(normalized + '/');
}

export function findOwners(rules: CodeownersRule[], changedFiles: string[]): string[] {
  const ownerSet = new Set<string>();

  for (const file of changedFiles) {
    let lastMatch: CodeownersRule | null = null;
    for (const rule of rules) {
      if (matchesPattern(rule.pattern, file)) {
        lastMatch = rule;
      }
    }
    if (lastMatch) {
      for (const owner of lastMatch.owners) {
        ownerSet.add(owner);
      }
    }
  }

  return [...ownerSet];
}
