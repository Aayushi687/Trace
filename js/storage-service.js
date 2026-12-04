/**
 * TRACE — Account-Scoped Persistent Browser Storage Service
 * Architecture:
 *  - IndexedDB ("trace_persistent_db"): stores uploaded File/Blob objects,
 *    extracted document text, and complete similarity comparison results.
 *  - localStorage: stores demo account metadata, active session, and
 *    lightweight analysis metadata (never large document text or base64 files).
 */

((global) => {
  "use strict";

  const DB_NAME = "trace_persistent_db";
  const DB_VERSION = 1;
  const STORE_SUBMISSIONS = "submissions";
  const STORE_ANALYSES = "analyses";
  const META_KEY_PREFIX = "trace_analysis_meta_";

  let dbPromise = null;

  function openDatabase() {
    if (!global.indexedDB) {
      return Promise.reject(new Error("IndexedDB is not supported in this browser."));
    }
    if (dbPromise) return dbPromise;

    dbPromise = new Promise((resolve, reject) => {
      try {
        const request = global.indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
          const db = event.target.result;

          if (!db.objectStoreNames.contains(STORE_SUBMISSIONS)) {
            const subStore = db.createObjectStore(STORE_SUBMISSIONS, { keyPath: "id" });
            subStore.createIndex("byAccountId", "accountId", { unique: false });
          }

          if (!db.objectStoreNames.contains(STORE_ANALYSES)) {
            const anaStore = db.createObjectStore(STORE_ANALYSES, { keyPath: "id" });
            anaStore.createIndex("byAccountId", "accountId", { unique: false });
          }
        };

        request.onsuccess = (event) => resolve(event.target.result);
        request.onerror = () => {
          dbPromise = null;
          reject(request.error || new Error("Failed to open IndexedDB."));
        };
        request.onblocked = () => {
          dbPromise = null;
          reject(new Error("IndexedDB open was blocked by another tab."));
        };
      } catch (err) {
        dbPromise = null;
        reject(err);
      }
    });

    return dbPromise;
  }

  function runTransaction(storeName, mode, operation) {
    return openDatabase().then(
      (db) =>
        new Promise((resolve, reject) => {
          try {
            const tx = db.transaction(storeName, mode);
            const store = tx.objectStore(storeName);
            const result = operation(store);

            tx.oncomplete = () => resolve(result && "result" in result ? result.result : result);
            tx.onerror = () => reject(tx.error || new Error(`IndexedDB error in ${storeName}.`));
            tx.onabort = () => reject(tx.error || new Error(`IndexedDB transaction aborted in ${storeName}.`));
          } catch (err) {
            reject(err);
          }
        })
    );
  }

  function getAllByAccount(storeName, accountId) {
    if (!accountId) return Promise.resolve([]);
    return openDatabase().then(
      (db) =>
        new Promise((resolve, reject) => {
          try {
            const tx = db.transaction(storeName, "readonly");
            const store = tx.objectStore(storeName);
            const index = store.index("byAccountId");
            const req = index.getAll(global.IDBKeyRange.only(accountId));

            req.onsuccess = () => {
              const rows = Array.isArray(req.result) ? req.result : [];
              // Defensive filter against corrupted rows
              resolve(rows.filter((r) => r && r.accountId === accountId));
            };
            req.onerror = () => reject(req.error || new Error(`Failed reading ${storeName}.`));
          } catch (err) {
            reject(err);
          }
        })
    );
  }

  /* ---------------- Submissions (IndexedDB) ---------------- */
  async function saveSubmission(accountId, docRecord, rawFile = null) {
    if (!accountId || !docRecord || !docRecord.id) return null;

    const record = {
      id: docRecord.id,
      accountId,
      name: String(docRecord.name || "Untitled"),
      ext: String(docRecord.ext || ""),
      typeLabel: String(docRecord.typeLabel || "FILE"),
      size: Number(docRecord.size || 0),
      sizeLabel: String(docRecord.sizeLabel || "0 B"),
      uploadedAt: docRecord.uploadedAt || new Date().toISOString(),
      fileBlob: rawFile instanceof global.Blob ? rawFile : docRecord.fileBlob || null,
      text: String(docRecord.text || ""),
      wordCount: Number(docRecord.wordCount || 0),
      status: String(docRecord.status || "ready"),
      statusLabel: String(docRecord.statusLabel || "Ready"),
      errorMessage: String(docRecord.errorMessage || ""),
    };

    await runTransaction(STORE_SUBMISSIONS, "readwrite", (store) => store.put(record));
    return record;
  }

  async function getSubmissionsByAccount(accountId) {
    const rows = await getAllByAccount(STORE_SUBMISSIONS, accountId);
    return rows.sort((a, b) => String(a.uploadedAt).localeCompare(String(b.uploadedAt)));
  }

  async function deleteSubmission(accountId, docId) {
    if (!accountId || !docId) return;
    await openDatabase().then(
      (db) =>
        new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_SUBMISSIONS, "readwrite");
          const store = tx.objectStore(STORE_SUBMISSIONS);
          const getReq = store.get(docId);
          getReq.onsuccess = () => {
            const existing = getReq.result;
            if (existing && existing.accountId === accountId) {
              store.delete(docId);
            }
          };
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error || new Error("Failed to delete submission."));
        })
    );
  }

  /* ---------------- Analyses (IndexedDB + localStorage metadata) ---------------- */
  function toLightweightMeta(analysis) {
    const high = Number((analysis.counts && analysis.counts.high) || 0);
    const moderate = Number((analysis.counts && analysis.counts.moderate) || 0);
    return {
      id: analysis.id,
      accountId: analysis.accountId,
      batchLabel: analysis.batchLabel,
      totalSubmissions: Number(analysis.totalSubmissions || 0),
      validCount: Number(analysis.validCount || 0),
      flaggedCount: Number(analysis.flaggedCount || 0),
      pairsCompared: Array.isArray(analysis.pairs) ? analysis.pairs.length : 0,
      reviewCount: high + moderate,
      counts: {
        high,
        moderate,
        low: Number((analysis.counts && analysis.counts.low) || 0),
      },
      topSimilarity: analysis.topSimilarity || "0.0%",
      docIds: Array.isArray(analysis.docIds) ? analysis.docIds : [],
      docNames: Array.isArray(analysis.docNames) ? analysis.docNames : [],
      createdAt: analysis.createdAt,
      completedAt: analysis.completedAt,
    };
  }

  function saveAnalysisMetaList(accountId, metaList) {
    if (!accountId) return;
    try {
      global.localStorage.setItem(
        `${META_KEY_PREFIX}${accountId}`,
        JSON.stringify(metaList.slice(0, 30))
      );
    } catch {
      // Ignore storage quota errors cleanly
    }
  }

  function getAnalysisMetaList(accountId) {
    if (!accountId) return [];
    try {
      const raw = global.localStorage.getItem(`${META_KEY_PREFIX}${accountId}`);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter((item) => item && item.accountId === accountId && item.id)
        : [];
    } catch {
      return [];
    }
  }

  async function syncMetaFromIndexedDB(accountId) {
    const analyses = await getAnalysesByAccount(accountId);
    const meta = analyses.map(toLightweightMeta);
    saveAnalysisMetaList(accountId, meta);
    return analyses;
  }

  async function saveAnalysis(accountId, analysisRecord) {
    if (!accountId || !analysisRecord || !analysisRecord.id) return null;
    const record = {
      ...analysisRecord,
      accountId,
    };
    await runTransaction(STORE_ANALYSES, "readwrite", (store) => store.put(record));
    await syncMetaFromIndexedDB(accountId);
    return record;
  }

  async function getAnalysesByAccount(accountId) {
    const rows = await getAllByAccount(STORE_ANALYSES, accountId);
    return rows.sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
  }

  async function deleteAnalysis(accountId, analysisId) {
    if (!accountId || !analysisId) return;
    await openDatabase().then(
      (db) =>
        new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_ANALYSES, "readwrite");
          const store = tx.objectStore(STORE_ANALYSES);
          const getReq = store.get(analysisId);
          getReq.onsuccess = () => {
            const existing = getReq.result;
            if (existing && existing.accountId === accountId) {
              store.delete(analysisId);
            }
          };
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error || new Error("Failed to delete analysis."));
        })
    );
    await syncMetaFromIndexedDB(accountId);
  }

  /**
   * Delete one submission AND keep stored analyses consistent by pruning pairs
   * referencing that submission (deleting an analysis if 0 pairs remain).
   */
  async function deleteSubmissionCascade(accountId, docId) {
    await deleteSubmission(accountId, docId);
    const analyses = await getAnalysesByAccount(accountId);

    for (const analysis of analyses) {
      const referencesDoc =
        (Array.isArray(analysis.docIds) && analysis.docIds.includes(docId)) ||
        (Array.isArray(analysis.pairs) &&
          analysis.pairs.some((p) => p.docAId === docId || p.docBId === docId));

      if (!referencesDoc) continue;

      const remainingPairs = (analysis.pairs || []).filter(
        (p) => p.docAId !== docId && p.docBId !== docId
      );

      if (remainingPairs.length === 0) {
        await deleteAnalysis(accountId, analysis.id);
      } else {
        const remainingDocIds = (analysis.docIds || []).filter((id) => id !== docId);
        const remainingNames = new Set();
        for (const p of remainingPairs) {
          remainingNames.add(p.docAName);
          remainingNames.add(p.docBName);
        }
        const counts = {
          high: remainingPairs.filter((p) => p.category === "high").length,
          moderate: remainingPairs.filter((p) => p.category === "moderate").length,
          low: remainingPairs.filter((p) => p.category === "low").length,
        };
        const updated = {
          ...analysis,
          docIds: remainingDocIds,
          docNames: Array.from(remainingNames),
          validCount: remainingNames.size,
          totalSubmissions: Math.max(remainingNames.size, (analysis.totalSubmissions || 1) - 1),
          counts,
          pairs: remainingPairs,
          topSimilarity: `${remainingPairs[0].similarity.toFixed(1)}%`,
          batchLabel: `${remainingNames.size} Documents (${Array.from(remainingNames).slice(0, 2).join(", ")}${remainingNames.size > 2 ? "..." : ""})`,
        };
        await runTransaction(STORE_ANALYSES, "readwrite", (store) => store.put(updated));
      }
    }

    await syncMetaFromIndexedDB(accountId);
  }

  /**
   * Clear ONLY the specified account's submissions, analyses, and metadata.
   * Never affects other demo accounts.
   */
  async function clearAccountData(accountId) {
    if (!accountId) return;

    const [subs, analyses] = await Promise.all([
      getSubmissionsByAccount(accountId),
      getAnalysesByAccount(accountId),
    ]);

    if (subs.length > 0) {
      await runTransaction(STORE_SUBMISSIONS, "readwrite", (store) => {
        for (const s of subs) store.delete(s.id);
      });
    }

    if (analyses.length > 0) {
      await runTransaction(STORE_ANALYSES, "readwrite", (store) => {
        for (const a of analyses) store.delete(a.id);
      });
    }

    try {
      global.localStorage.removeItem(`${META_KEY_PREFIX}${accountId}`);
    } catch {
      // Ignore storage errors
    }
  }

  global.TRACE = global.TRACE || {};
  global.TRACE.Storage = {
    openDatabase,
    saveSubmission,
    getSubmissionsByAccount,
    deleteSubmission,
    deleteSubmissionCascade,
    saveAnalysis,
    getAnalysesByAccount,
    deleteAnalysis,
    getAnalysisMetaList,
    clearAccountData,
  };
})(window);
