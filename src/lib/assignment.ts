export interface PickReviewerInput {
  eligibleLogins: string[];
  currentLoadByLogin: Record<string, number>;
  authorLogin: string;
  unavailableLogins: string[];
}

export function pickReviewer(input: PickReviewerInput): string | null {
  const { eligibleLogins, currentLoadByLogin, authorLogin, unavailableLogins } = input;
  const unavailableSet = new Set(unavailableLogins);

  const candidates = eligibleLogins.filter(
    (login) => login !== authorLogin && !unavailableSet.has(login),
  );

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    const loadA = currentLoadByLogin[a] ?? 0;
    const loadB = currentLoadByLogin[b] ?? 0;
    if (loadA !== loadB) return loadA - loadB;
    return a.localeCompare(b);
  });

  return candidates[0];
}
