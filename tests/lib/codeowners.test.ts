import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseCodeowners, findOwners } from '../../src/lib/codeowners';

const fixture = readFileSync(join(__dirname, '../fixtures/CODEOWNERS'), 'utf8');

describe('parseCodeowners', () => {
  it('parses rules from a CODEOWNERS file', () => {
    const rules = parseCodeowners(fixture);
    expect(rules).toHaveLength(5);
    expect(rules[0]).toEqual({ pattern: '*', owners: ['@org/core-team'] });
    expect(rules[4]).toEqual({ pattern: '/src/api/', owners: ['@charlie', '@org/backend-team'] });
  });

  it('skips blank lines and comments', () => {
    const rules = parseCodeowners('# comment\n\n* @owner\n');
    expect(rules).toHaveLength(1);
  });

  it('returns empty array for empty input', () => {
    expect(parseCodeowners('')).toEqual([]);
  });
});

describe('findOwners', () => {
  const rules = parseCodeowners(fixture);

  it('matches the last matching rule (CODEOWNERS semantics)', () => {
    const owners = findOwners(rules, ['src/api/handler.ts']);
    expect(owners).toEqual(['@charlie', '@org/backend-team']);
  });

  it('matches file extension patterns', () => {
    const owners = findOwners(rules, ['app.tsx']);
    expect(owners).toEqual(['@org/frontend-team']);
  });

  it('matches directory patterns', () => {
    const owners = findOwners(rules, ['src/components/Button.tsx']);
    expect(owners).toEqual(['@alice', '@bob']);
  });

  it('falls back to global pattern', () => {
    const owners = findOwners(rules, ['README.md']);
    expect(owners).toEqual(['@org/core-team']);
  });

  it('deduplicates owners across multiple files', () => {
    const owners = findOwners(rules, ['src/api/a.ts', 'src/api/b.ts']);
    expect(owners).toEqual(['@charlie', '@org/backend-team']);
  });

  it('merges owners from different matching rules for different files', () => {
    const owners = findOwners(rules, ['docs/guide.md', 'src/api/handler.ts']);
    expect(owners).toContain('@org/docs-team');
    expect(owners).toContain('@charlie');
  });

  it('returns empty array when no rules exist', () => {
    expect(findOwners([], ['any-file.ts'])).toEqual([]);
  });
});
