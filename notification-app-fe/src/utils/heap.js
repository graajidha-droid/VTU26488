/**
 * Bounded Max-Heap Implementation for Priority Inbox (Stage 6)
 * Maintains top-N notifications efficiently.
 */

export class MaxHeap {
  constructor() {
    this.heap = [];
  }

  size() {
    return this.heap.length;
  }

  peek() {
    return this.heap[0] || null;
  }

  /** Returns the item with the MINIMUM score (used for bounded heap) */
  peekMin() {
    if (this.heap.length === 0) return null;
    let minIdx = Math.floor(this.heap.length / 2);
    for (let i = minIdx + 1; i < this.heap.length; i++) {
      if (this.heap[i].score < this.heap[minIdx].score) {
        minIdx = i;
      }
    }
    return { item: this.heap[minIdx], index: minIdx };
  }

  insert(item) {
    this.heap.push(item);
    this._bubbleUp(this.heap.length - 1);
  }

  extractMax() {
    if (this.heap.length === 0) return null;
    const max = this.heap[0];
    const last = this.heap.pop();
    if (this.heap.length > 0) {
      this.heap[0] = last;
      this._siftDown(0);
    }
    return max;
  }

  removeAtIndex(index) {
    const last = this.heap.pop();
    if (index < this.heap.length) {
      this.heap[index] = last;
      this._bubbleUp(index);
      this._siftDown(index);
    }
  }

  _bubbleUp(index) {
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.heap[parent].score < this.heap[index].score) {
        [this.heap[parent], this.heap[index]] = [this.heap[index], this.heap[parent]];
        index = parent;
      } else break;
    }
  }

  _siftDown(index) {
    const n = this.heap.length;
    while (true) {
      let largest = index;
      const left  = 2 * index + 1;
      const right = 2 * index + 2;
      if (left < n  && this.heap[left].score  > this.heap[largest].score) largest = left;
      if (right < n && this.heap[right].score > this.heap[largest].score) largest = right;
      if (largest !== index) {
        [this.heap[largest], this.heap[index]] = [this.heap[index], this.heap[largest]];
        index = largest;
      } else break;
    }
  }

  toSortedArray() {
    const copy = new MaxHeap();
    copy.heap = [...this.heap];
    const result = [];
    while (copy.size() > 0) result.push(copy.extractMax());
    return result;
  }
}

export class BoundedPriorityQueue {
  constructor(maxSize) {
    this.maxSize = maxSize;
    this.heap = new MaxHeap();
  }

  insert(scoredNotification) {
    if (this.heap.size() < this.maxSize) {
      this.heap.insert(scoredNotification);
    } else {
      const minEntry = this.heap.peekMin();
      if (minEntry && scoredNotification.score > minEntry.item.score) {
        this.heap.removeAtIndex(minEntry.index);
        this.heap.insert(scoredNotification);
      }
    }
  }

  getTopN() {
    return this.heap.toSortedArray();
  }

  size() {
    return this.heap.size();
  }
}

/**
 * Compute the priority score for a notification
 * score = weight(type) * e^(-lambda * hours_since_created)
 */
export function computeScore(notification) {
  const type = notification.type || notification.Type || "Event";
  const timestamp = notification.created_at || notification.Timestamp || notification.timestamp || new Date().toISOString();
  
  const TYPE_WEIGHTS = {
    Placement: 3,
    Result: 2,
    Event: 1,
  };

  const weight = TYPE_WEIGHTS[type] || 1;
  const createdAt = new Date(timestamp);
  const hoursOld = (Date.now() - createdAt.getTime()) / (1000 * 60 * 60);
  const LAMBDA = 0.05; // recency decay constant
  const recencyFactor = Math.exp(-LAMBDA * hoursOld);
  return weight * recencyFactor;
}
