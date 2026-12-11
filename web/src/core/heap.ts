/** Min-heap on (priority, tie), like Python's heapq of tuples: equal priorities pop in insertion order. */
export class Heap {
  private f: number[] = [];
  private t: number[] = [];
  private v: number[] = [];

  get size(): number { return this.v.length; }

  private less(i: number, j: number): boolean {
    return this.f[i] < this.f[j] || (this.f[i] === this.f[j] && this.t[i] < this.t[j]);
  }

  private swap(i: number, j: number): void {
    [this.f[i], this.f[j]] = [this.f[j], this.f[i]];
    [this.t[i], this.t[j]] = [this.t[j], this.t[i]];
    [this.v[i], this.v[j]] = [this.v[j], this.v[i]];
  }

  push(f: number, t: number, v: number): void {
    this.f.push(f); this.t.push(t); this.v.push(v);
    let i = this.v.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!this.less(i, p)) break;
      this.swap(i, p); i = p;
    }
  }

  pop(): number {
    const top = this.v[0], last = this.v.length - 1;
    this.swap(0, last); this.f.pop(); this.t.pop(); this.v.pop();
    let i = 0;
    for (;;) {
      const l = 2 * i + 1, r = l + 1;
      let m = i;
      if (l < this.v.length && this.less(l, m)) m = l;
      if (r < this.v.length && this.less(r, m)) m = r;
      if (m === i) break;
      this.swap(i, m); i = m;
    }
    return top;
  }
}
