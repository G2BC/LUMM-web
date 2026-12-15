export type NameSegment = { text: string; italic: boolean };

// Infrageneric/infraspecific rank connectors: always roman, and the epithet after
// them is italic even when it follows an author citation (or is capitalised, e.g. sect.).
const RANK_CONNECTORS = new Set([
  "subsp.",
  "ssp.",
  "var.",
  "subvar.",
  "f.",
  "forma",
  "subf.",
  "sect.",
  "subsect.",
  "ser.",
  "subg.",
  "subgen.",
]);

// Infrageneric ranks take a capitalised epithet (sect. Calodontes); infraspecific ranks a
// lowercase one, which keeps "L. f. Sacc." (f. = filius) out of italics.
const INFRAGENERIC_CONNECTORS = new Set(["sect.", "subsect.", "ser.", "subg.", "subgen."]);

// Open-nomenclature qualifiers: always roman. Multi-word ones are matched as sequences.
const QUALIFIERS = [
  ["sp.", "nov."],
  ["comb.", "nov."],
  ["stat.", "nov."],
  ["nom.", "nud."],
  ["nom.", "inval."],
  ["s.", "lat."],
  ["s.", "str."],
  ["cf."],
  ["aff."],
  ["sp."],
  ["spp."],
  ["s.l."],
  ["s.str."],
  ["agg."],
  ["indet."],
  ["gen."],
  ["?"],
  ["×"],
];

const AUTHOR_PARTICLES = new Set([
  "de",
  "van",
  "von",
  "du",
  "da",
  "der",
  "den",
  "ten",
  "ter",
  "la",
  "le",
  "y",
  "ex",
  "in",
]);

const LATIN_WORD = /^[A-Za-zÀ-ÿ-]+$/;
const GENUS_ABBREVIATION = /^[A-Z]\.$/;
const AUTHOR_MARKER = /[().&\d[,]/;

function isCapitalised(word: string) {
  return word.charAt(0) !== word.charAt(0).toLowerCase();
}

function matchQualifier(words: string[], index: number) {
  for (const sequence of QUALIFIERS) {
    const matches = sequence.every((part, offset) => words[index + offset]?.toLowerCase() === part);
    if (matches) return sequence.length;
  }
  return 0;
}

/**
 * Splits a scientific name into italic (genus and below) and roman segments
 * (rank connectors, qualifiers, author citations, years, identifiers).
 * Concatenating every segment's text returns the input unchanged.
 */
export function parseScientificName(input: string): NameSegment[] {
  if (!input) return [];

  const tokens = input.split(/(\s+)/).filter((token) => token !== "");
  const wordIndexes: number[] = [];
  tokens.forEach((token, index) => {
    if (!/^\s+$/.test(token)) wordIndexes.push(index);
  });
  const words = wordIndexes.map((index) => tokens[index]);
  const italicWords = new Array<boolean>(words.length).fill(false);

  let inAuthor = false;
  let afterConnector: string | null = null;
  let seenEpithet = false;

  for (let i = 0; i < words.length; ) {
    const word = words[i];
    const lower = word.toLowerCase();

    if (RANK_CONNECTORS.has(lower)) {
      afterConnector = lower;
      i += 1;
      continue;
    }

    const qualifierLength = matchQualifier(words, i);
    if (qualifierLength) {
      afterConnector = null;
      i += qualifierLength;
      continue;
    }

    if (afterConnector) {
      const allowsCapital = INFRAGENERIC_CONNECTORS.has(afterConnector);
      afterConnector = null;
      if (LATIN_WORD.test(word) && (allowsCapital || !isCapitalised(word))) {
        italicWords[i] = true;
        seenEpithet = true;
      }
      i += 1;
      continue;
    }

    if (inAuthor) {
      i += 1;
      continue;
    }

    const isFirst = i === 0;
    const isLatin = LATIN_WORD.test(word);

    if (isFirst && (isLatin || GENUS_ABBREVIATION.test(word))) {
      italicWords[i] = true;
      seenEpithet = true;
      i += 1;
      continue;
    }

    const startsAuthor =
      !isLatin ||
      isCapitalised(word) ||
      AUTHOR_MARKER.test(word) ||
      (seenEpithet && AUTHOR_PARTICLES.has(lower));

    if (startsAuthor) {
      inAuthor = true;
      i += 1;
      continue;
    }

    italicWords[i] = true;
    seenEpithet = true;
    i += 1;
  }

  const segments: NameSegment[] = [];
  const push = (text: string, italic: boolean) => {
    const last = segments[segments.length - 1];
    if (last && last.italic === italic) last.text += text;
    else segments.push({ text, italic });
  };

  let wordCursor = 0;
  tokens.forEach((token, index) => {
    if (wordIndexes[wordCursor] === index) {
      push(token, italicWords[wordCursor]);
      wordCursor += 1;
      return;
    }
    // Whitespace joining two italic words stays inside the italic run.
    const prevItalic = wordCursor > 0 && italicWords[wordCursor - 1];
    const nextItalic = wordCursor < words.length && italicWords[wordCursor];
    push(token, Boolean(prevItalic && nextItalic));
  });

  return segments;
}
