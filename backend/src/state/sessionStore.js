import crypto from 'node:crypto';

export class SessionStore {
  constructor({ sessionTtlMs = 30 * 60 * 1000, maxSessions = 1000 } = {}) {
    this.sessionTtlMs = sessionTtlMs;
    this.maxSessions = maxSessions;
    this.sessions = new Map();
    this.activeLocks = new Set();
  }

  pruneExpired(now = Date.now()) {
    for (const [id, session] of this.sessions.entries()) {
      if (session.expiresAt <= now && !this.activeLocks.has(id)) {
        this.sessions.delete(id);
      }
    }
  }

  evictOldestIfFull() {
    while (this.sessions.size >= this.maxSessions) {
      let oldestId = null;
      for (const id of this.sessions.keys()) {
        if (!this.activeLocks.has(id)) {
          oldestId = id;
          break;
        }
      }
      if (!oldestId) {
        break;
      }
      this.sessions.delete(oldestId);
    }
  }

  createSession(now = Date.now()) {
    this.pruneExpired(now);
    this.evictOldestIfFull();

    const sessionId = crypto.randomUUID();
    const session = {
      sessionId,
      turnCount: 0,
      hintCount: 0,
      maxHints: 2,
      clarificationUsed: false,
      conversationHistory: [],
      demonstratedSkills: [],
      misconceptions: [],
      status: 'ACTIVE',
      understandingLevel: null,
      assessmentReason: null,
      nextStep: null,
      solutionRevealed: false,
      createdAt: now,
      updatedAt: now,
      expiresAt: now + this.sessionTtlMs,
    };

    this.sessions.set(sessionId, session);
    return structuredClone(session);
  }

  getSession(sessionId, now = Date.now()) {
    const session = this.sessions.get(sessionId);
    if (!session) {
      return { outcome: 'NOT_FOUND', session: null };
    }
    if (session.expiresAt <= now) {
      if (!this.activeLocks.has(sessionId)) {
        this.sessions.delete(sessionId);
      }
      return { outcome: 'EXPIRED', session: null };
    }
    return { outcome: 'FOUND', session: structuredClone(session) };
  }

  saveSession(session, now = Date.now()) {
    const updated = {
      ...structuredClone(session),
      updatedAt: now,
      expiresAt: now + this.sessionTtlMs,
    };
    // Refresh insertion order for LRU-like eviction on bounded map
    this.sessions.delete(updated.sessionId);
    this.sessions.set(updated.sessionId, updated);
    return structuredClone(updated);
  }

  tryAcquireLock(sessionId) {
    if (this.activeLocks.has(sessionId)) {
      return false;
    }
    this.activeLocks.add(sessionId);
    return true;
  }

  releaseLock(sessionId) {
    this.activeLocks.delete(sessionId);
  }

  getStats() {
    this.pruneExpired();
    return {
      activeSessions: this.sessions.size,
      maxSessions: this.maxSessions,
      sessionTtlMs: this.sessionTtlMs,
    };
  }

  clear() {
    this.sessions.clear();
    this.activeLocks.clear();
  }
}
