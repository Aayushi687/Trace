/**
 * TRACE — Actual Document Similarity Engine
 * Implements:
 *  1. Text normalization
 *  2. Sentence segmentation (with exact character offsets)
 *  3. Tokenization
 *  4. Smoothed TF-IDF vectorization
 *  5. Cosine similarity for every unique document pair
 *  6. Matching sentence & passage identification for side-by-side evidence
 */

((global) => {
  "use strict";

  const STOP_WORDS = new Set([
    "a", "an", "and", "are", "as", "at", "be", "been", "being", "by", "can",
    "could", "did", "do", "does", "for", "from", "had", "has", "have", "he",
    "her", "hers", "him", "his", "how", "i", "if", "in", "into", "is", "it",
    "its", "may", "might", "more", "most", "must", "no", "not", "of", "on",
    "or", "our", "out", "she", "should", "so", "some", "such", "than", "that",
    "the", "their", "them", "then", "there", "these", "they", "this", "those",
    "through", "to", "too", "under", "up", "use", "very", "was", "we", "were",
    "what", "when", "where", "which", "while", "who", "will", "with", "would",
    "you", "your",
  ]);

  const WORD_REGEX = /[a-z0-9]+(?:'[a-z0-9]+)*/gi;

  /**
   * Normalize text for matching while keeping raw extracted text intact for display.
   */
  function normalizeText(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/\s+/g, " ")
      .trim();
  }

  /**
   * Tokenize a string into normalized content tokens (optionally filtering stopwords).
   */
  function tokenize(text, removeStopWords = true) {
    const matches = normalizeText(text).match(WORD_REGEX);
    if (!matches) return [];
    if (!removeStopWords) return matches;
    return matches.filter((t) => t.length > 1 && !STOP_WORDS.has(t));
  }

  /**
   * Segment raw text into sentences/clauses while recording exact character [start, end] offsets.
   */
  function segmentSentences(rawText) {
    const text = String(rawText || "");
    const sentences = [];
    // Match non-empty segments delimited by sentence-ending punctuation or blank lines/newlines
    const segRegex = /[^\n.!?]+(?:[.!?]+|$)/g;
    let match;

    while ((match = segRegex.exec(text)) !== null) {
      const rawSegment = match[0];
      const leadingSpaces = rawSegment.search(/\S/);
      if (leadingSpaces === -1) continue;

      const trimmed = rawSegment.trim();
      const start = match.index + leadingSpaces;
      const end = start + trimmed.length;

      const allTokens = tokenize(trimmed, false);
      const contentTokens = tokenize(trimmed, true);

      // Require at least 4 total words or 3 content tokens to avoid trivial header fragments
      if (allTokens.length >= 4 && contentTokens.length >= 3) {
        sentences.push({
          text: trimmed,
          start,
          end,
          allTokens,
          contentTokens,
          contentSet: new Set(contentTokens),
        });
      }
    }

    return sentences;
  }

  /**
   * Prepare a document record for corpus TF-IDF & pairwise comparison.
   */
  function prepareDocument(docRecord) {
    const text = String(docRecord.text || "");
    const normalized = normalizeText(text);
    const tokens = tokenize(text, true);
    const allTokens = tokenize(text, false);
    const sentences = segmentSentences(text);

    const termCounts = new Map();
    for (const tok of tokens) {
      termCounts.set(tok, (termCounts.get(tok) || 0) + 1);
    }

    return {
      id: docRecord.id,
      name: docRecord.name,
      typeLabel: docRecord.typeLabel,
      sizeLabel: docRecord.sizeLabel,
      text,
      normalized,
      tokens,
      allTokens,
      wordCount: allTokens.length,
      sentences,
      termCounts,
      tfidfVector: new Map(),
      vectorNorm: 0,
    };
  }

  /**
   * Compute smoothed IDF across the prepared corpus and build L2-normalized TF-IDF vectors.
   * Uses smoothed IDF: ln((N + 1) / (df + 1)) + 1 so 2-document pairs retain shared-term weights.
   */
  function buildCorpusTfIdf(preparedDocs) {
    const docCount = preparedDocs.length;
    if (docCount === 0) return preparedDocs;

    const docFreq = new Map();
    for (const doc of preparedDocs) {
      for (const term of doc.termCounts.keys()) {
        docFreq.set(term, (docFreq.get(term) || 0) + 1);
      }
    }

    for (const doc of preparedDocs) {
      const totalTerms = Math.max(1, doc.tokens.length);
      const vector = new Map();
      let sumSquares = 0;

      for (const [term, count] of doc.termCounts.entries()) {
        const tf = count / totalTerms;
        const df = docFreq.get(term) || 1;
        const idf = Math.log((docCount + 1) / (df + 1)) + 1;
        const weight = tf * idf;
        vector.set(term, weight);
        sumSquares += weight * weight;
      }

      doc.tfidfVector = vector;
      doc.vectorNorm = Math.sqrt(sumSquares);
    }

    return preparedDocs;
  }

  /**
   * Compute exact Cosine Similarity between two TF-IDF document vectors (0..1).
   */
  function cosineSimilarity(docA, docB) {
    if (docA.vectorNorm === 0 || docB.vectorNorm === 0) return 0;

    const [smaller, larger] =
      docA.tfidfVector.size <= docB.tfidfVector.size
        ? [docA.tfidfVector, docB.tfidfVector]
        : [docB.tfidfVector, docA.tfidfVector];

    let dot = 0;
    for (const [term, weightA] of smaller.entries()) {
      const weightB = larger.get(term);
      if (weightB !== undefined) {
        dot += weightA * weightB;
      }
    }

    const rawCosine = dot / (docA.vectorNorm * docB.vectorNorm);
    return Math.max(0, Math.min(1, rawCosine));
  }

  /**
   * Measure sentence-level similarity using normalized content token overlap
   * and consecutive bigram overlap so borrowed/paraphrased sentences are accurately linked.
   */
  function scoreSentenceMatch(sentA, sentB) {
    if (sentA.contentSet.size === 0 || sentB.contentSet.size === 0) return 0;

    let sharedContent = 0;
    for (const tok of sentA.contentSet) {
      if (sentB.contentSet.has(tok)) sharedContent++;
    }

    if (sharedContent < 3) return 0;

    const unionSize = sentA.contentSet.size + sentB.contentSet.size - sharedContent;
    const jaccard = unionSize === 0 ? 0 : sharedContent / unionSize;

    // Bigram overlap over allTokens captures word-order preservation
    const bigramsA = new Set();
    for (let i = 0; i < sentA.allTokens.length - 1; i++) {
      bigramsA.add(`${sentA.allTokens[i]} ${sentA.allTokens[i + 1]}`);
    }
    const bigramsB = new Set();
    for (let j = 0; j < sentB.allTokens.length - 1; j++) {
      bigramsB.add(`${sentB.allTokens[j]} ${sentB.allTokens[j + 1]}`);
    }

    let sharedBigrams = 0;
    for (const bg of bigramsA) {
      if (bigramsB.has(bg)) sharedBigrams++;
    }
    const bgUnion = bigramsA.size + bigramsB.size - sharedBigrams;
    const bigramJaccard = bgUnion === 0 ? 0 : sharedBigrams / bgUnion;

    return 0.65 * jaccard + 0.35 * bigramJaccard;
  }

  /**
   * Identify matching sentences/passages between two prepared documents.
   */
  function findMatchingPassages(docA, docB, threshold = 0.42) {
    const candidates = [];

    for (let i = 0; i < docA.sentences.length; i++) {
      const sA = docA.sentences[i];
      let bestJ = -1;
      let bestScore = 0;

      for (let j = 0; j < docB.sentences.length; j++) {
        const score = scoreSentenceMatch(sA, docB.sentences[j]);
        if (score >= threshold && score > bestScore) {
          bestScore = score;
          bestJ = j;
        }
      }

      if (bestJ !== -1) {
        candidates.push({
          idxA: i,
          idxB: bestJ,
          sentA: sA,
          sentB: docB.sentences[bestJ],
          matchScore: Math.round(bestScore * 100),
        });
      }
    }

    // Deduplicate target sentences in docB by keeping highest-scoring match per sentence
    const usedB = new Map();
    for (const cand of candidates) {
      const prev = usedB.get(cand.idxB);
      if (!prev || cand.matchScore > prev.matchScore) {
        usedB.set(cand.idxB, cand);
      }
    }

    const chosen = Array.from(usedB.values()).sort((a, b) => a.idxA - b.idxA);

    return chosen.map((item, index) => ({
      id: `p-${index}`,
      number: index + 1,
      colorClass: `passage-color-${index % 4}`,
      rangeA: { start: item.sentA.start, end: item.sentA.end },
      rangeB: { start: item.sentB.start, end: item.sentB.end },
      excerptA: item.sentA.text,
      excerptB: item.sentB.text,
      matchScore: item.matchScore,
    }));
  }

  /**
   * Compare a single pair (docA, docB) using precomputed corpus TF-IDF vectors + passage matching.
   */
  function compareDocumentPair(docA, docB) {
    const cosine = cosineSimilarity(docA, docB);
    const similarity = Math.min(100, Math.round(cosine * 1000) / 10);

    let category = "low";
    if (similarity >= 60) category = "high";
    else if (similarity >= 30) category = "moderate";

    const linkedPassages = findMatchingPassages(docA, docB);
    const matchingExcerpts = linkedPassages.map((p) => ({
      number: p.number,
      excerptA: p.excerptA,
      excerptB: p.excerptB,
      matchScore: p.matchScore,
    }));

    return {
      id: `${docA.id}__${docB.id}`,
      docA,
      docB,
      docAName: docA.name,
      docBName: docB.name,
      similarity,
      category,
      matchingPassageCount: linkedPassages.length,
      linkedPassages,
      matchingExcerpts,
    };
  }

  global.TRACE = global.TRACE || {};
  global.TRACE.Engine = {
    normalizeText,
    tokenize,
    segmentSentences,
    prepareDocument,
    buildCorpusTfIdf,
    cosineSimilarity,
    findMatchingPassages,
    compareDocumentPair,
  };
})(window);
