import { describe, it, expect } from 'vitest';
import { pickReviewer } from '../../src/lib/assignment';

describe('pickReviewer', () => {
  it('picks the reviewer with the lowest load', () => {
    const result = pickReviewer({
      eligibleLogins: ['alice', 'bob', 'charlie'],
      currentLoadByLogin: { alice: 3, bob: 1, charlie: 2 },
      authorLogin: 'dave',
      unavailableLogins: [],
    });
    expect(result).toBe('bob');
  });

  it('excludes the PR author', () => {
    const result = pickReviewer({
      eligibleLogins: ['alice', 'bob'],
      currentLoadByLogin: { alice: 5, bob: 0 },
      authorLogin: 'bob',
      unavailableLogins: [],
    });
    expect(result).toBe('alice');
  });

  it('excludes unavailable reviewers', () => {
    const result = pickReviewer({
      eligibleLogins: ['alice', 'bob', 'charlie'],
      currentLoadByLogin: { alice: 0, bob: 1, charlie: 2 },
      authorLogin: 'dave',
      unavailableLogins: ['alice'],
    });
    expect(result).toBe('bob');
  });

  it('returns null when no eligible reviewers remain', () => {
    const result = pickReviewer({
      eligibleLogins: ['alice'],
      currentLoadByLogin: { alice: 0 },
      authorLogin: 'alice',
      unavailableLogins: [],
    });
    expect(result).toBeNull();
  });

  it('returns null for empty eligible list', () => {
    const result = pickReviewer({
      eligibleLogins: [],
      currentLoadByLogin: {},
      authorLogin: 'alice',
      unavailableLogins: [],
    });
    expect(result).toBeNull();
  });

  it('defaults missing load to 0', () => {
    const result = pickReviewer({
      eligibleLogins: ['alice', 'bob'],
      currentLoadByLogin: { alice: 2 },
      authorLogin: 'dave',
      unavailableLogins: [],
    });
    expect(result).toBe('bob');
  });

  it('breaks ties deterministically by login name', () => {
    const result = pickReviewer({
      eligibleLogins: ['charlie', 'alice', 'bob'],
      currentLoadByLogin: { charlie: 0, alice: 0, bob: 0 },
      authorLogin: 'dave',
      unavailableLogins: [],
    });
    expect(result).toBe('alice');
  });
});
