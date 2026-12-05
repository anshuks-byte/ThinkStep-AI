export class KeyRotator {
  constructor(keys = []) {
    this.keys = Array.isArray(keys) ? [...keys] : [];
    this.cursor = 0;
    this.cooldowns = new Map();
  }

  size() {
    return this.keys.length;
  }

  getRotationOrder(now = Date.now()) {
    if (this.keys.length === 0) {
      return [];
    }

    const order = [];
    for (let offset = 0; offset < this.keys.length; offset += 1) {
      const idx = (this.cursor + offset) % this.keys.length;
      const cooldownUntil = this.cooldowns.get(idx) || 0;
      if (cooldownUntil <= now) {
        this.cooldowns.delete(idx);
        order.push(idx);
      }
    }

    // Advance round-robin pointer for subsequent requests
    this.cursor = (this.cursor + 1) % this.keys.length;
    return order;
  }

  getKeyAt(index) {
    return this.keys[index] || null;
  }

  markCooldown(index, durationMs = 60000, now = Date.now()) {
    if (index >= 0 && index < this.keys.length && durationMs > 0) {
      this.cooldowns.set(index, now + durationMs);
    }
  }

  getStats(now = Date.now()) {
    let cooledDownKeys = 0;
    for (const [idx, until] of this.cooldowns.entries()) {
      if (until > now) {
        cooledDownKeys += 1;
      } else {
        this.cooldowns.delete(idx);
      }
    }
    return {
      totalKeys: this.keys.length,
      availableKeys: Math.max(0, this.keys.length - cooledDownKeys),
      cooledDownKeys,
    };
  }
}
