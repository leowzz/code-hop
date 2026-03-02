export interface ParsedInput {
  target: string;
  line: number;
  hasExplicitLine: boolean;
  symbol?: string;
}

export interface TargetCandidate {
  rawTarget: string;
  displayPath: string;
  pattern: string;
}

export function parseSmartJumpInput(input: string): ParsedInput | null {
  const value = input.trim();
  if (!value) {
    return null;
  }

  const segments = value.split(':');
  const target = (segments[0] ?? '').trim();
  if (!target) {
    return null;
  }

  const symbolSegment = (segments[1] ?? '').trim();
  const tail = (segments[segments.length - 1] ?? '').trim();
  const hasExplicitLine = /^\d+$/.test(tail);
  const lineStr = hasExplicitLine ? tail : undefined;
  const line = Math.max(1, Number.parseInt(lineStr ?? '1', 10) || 1);
  const inferredSymbol = target.includes('.') ? target.split('.').at(-1)?.trim() : undefined;
  const symbol = symbolSegment || (!hasExplicitLine ? inferredSymbol : undefined);

  return {
    target,
    line,
    hasExplicitLine,
    symbol: symbol || undefined
  };
}

export function buildSearchPattern(target: string): string {
  const relativePath = target.includes('/') ? target : target.replace(/\./g, '/');
  const hasExtension = /\/?[^/]+\.[^/]+$/.test(relativePath);
  return hasExtension ? `**/${relativePath}` : `**/${relativePath}{,.*}`;
}

export function buildTargetCandidates(target: string): TargetCandidate[] {
  const normalized = target.trim();
  if (!normalized) {
    return [];
  }

  const parent = normalized.includes('.') ? normalized.slice(0, normalized.lastIndexOf('.')) : '';
  const rawTargets = [...new Set([normalized, parent].filter(Boolean))];

  return rawTargets.map((rawTarget) => {
    const displayPath = rawTarget.includes('/') ? rawTarget : rawTarget.replace(/\./g, '/');
    return {
      rawTarget,
      displayPath,
      pattern: buildSearchPattern(rawTarget)
    };
  });
}

export function toSafeLineIndex(requestedLine: number, lineCount: number): number {
  const lineIndex = Math.max(0, requestedLine - 1);
  return Math.min(lineIndex, Math.max(lineCount - 1, 0));
}

function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function findSymbolDefinitionLine(content: string, symbol: string): number | null {
  const name = symbol.trim();
  if (!name) {
    return null;
  }

  const escaped = escapeRegex(name);
  const lines = content.split(/\r?\n/);
  const patterns = [
    new RegExp(`^\\s*(?:async\\s+)?def\\s+${escaped}\\b`),
    new RegExp(`^\\s*class\\s+${escaped}\\b`),
    new RegExp(`^\\s*function\\s+${escaped}\\b`),
    new RegExp(`^\\s*(?:const|let|var)\\s+${escaped}\\s*=\\s*(?:async\\s*)?(?:\\([^)]*\\)|[A-Za-z0-9_$]+)\\s*=>`),
    new RegExp(`^\\s*(?:public|private|protected|internal|static|async|override|final|open|abstract|suspend|\\s)+\\w[\\w<>,\\[\\]?]*\\s+${escaped}\\s*\\(`),
    new RegExp(`^\\s*(?:public|private|protected|internal|static|async|override|\\s)*${escaped}\\s*\\([^)]*\\)\\s*[{:=>]`)
  ];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (patterns.some((pattern) => pattern.test(line))) {
      return i + 1;
    }
  }

  return null;
}
