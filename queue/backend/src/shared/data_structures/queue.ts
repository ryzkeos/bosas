class QueueNode<T> {
  next: QueueNode<T> | null = null;
  constructor(public value: T) {}
}

export class Queue<T> {
  private head: QueueNode<T> | null = null;
  private tail: QueueNode<T> | null = null;
  private count = 0;

  enqueue(value: T): void {
    const node = new QueueNode(value);
    if (this.tail) this.tail.next = node;
    else this.head = node;
    this.tail = node;
    this.count += 1;
  }

  dequeue(): T | undefined {
    if (!this.head) return undefined;
    const node = this.head;
    this.head = node.next;
    if (!this.head) this.tail = null;
    this.count -= 1;
    return node.value;
  }

  peek(): T | undefined {
    return this.head?.value;
  }

  size(): number {
    return this.count;
  }

  is_empty(): boolean {
    return this.count === 0;
  }

  to_array(): T[] {
    const items: T[] = [];
    let node = this.head;
    while (node) {
      items.push(node.value);
      node = node.next;
    }
    return items;
  }

  dequeue_first_match(predicate: (value: T) => boolean): T | undefined {
    let found: T | undefined;
    let has_found = false;
    const total = this.count;
    for (let index = 0; index < total; index += 1) {
      const item = this.dequeue() as T;
      if (!has_found && predicate(item)) {
        found = item;
        has_found = true;
      } else {
        this.enqueue(item);
      }
    }
    return found;
  }
}
