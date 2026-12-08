// Binary search tree with recorded operations.
//
// Nodes live in a Map keyed by id so frames can store cheap snapshots
// ({ id, value, left, right } objects) and the renderer can animate each node
// smoothly from its old position to its new one.

export const BST_PSEUDO = [
  'insert(node, v)',
  '  if node is empty: return new node(v)',
  '  if v < node.value: node.left ← insert(node.left, v)',
  '  else if v > node.value: node.right ← insert(node.right, v)',
  'search(node, v)',
  '  if node is empty: return "not found"',
  '  if v = node.value: return node',
  '  if v < node.value: return search(node.left, v)',
  '  return search(node.right, v)',
  'delete(node, v)',
  '  find the node holding v',
  '  if it has 0 or 1 children: replace it with that child',
  '  else: copy the in-order successor (smallest on the right) into it',
  '        then delete the successor from the right subtree',
];

export class BST {
  constructor(values = []) {
    this.nodes = new Map();
    this.root = null;
    this.nextId = 1;
    this.frames = [];
    for (const v of values) this.#insertQuiet(v);
  }

  get size() {
    return this.nodes.size;
  }

  snapshot() {
    return { root: this.root, nodes: [...this.nodes.values()].map((n) => ({ ...n })) };
  }

  #snap(line, message, highlight = {}, extra = {}) {
    this.frames.push({ tree: this.snapshot(), line, message, highlight, ...extra });
  }

  #make(value) {
    const node = { id: this.nextId++, value, left: null, right: null };
    this.nodes.set(node.id, node);
    return node;
  }

  #insertQuiet(value) {
    if (this.root === null) {
      this.root = this.#make(value).id;
      return;
    }
    let cur = this.nodes.get(this.root);
    for (;;) {
      if (value === cur.value) return;
      const side = value < cur.value ? 'left' : 'right';
      if (cur[side] === null) {
        cur[side] = this.#make(value).id;
        return;
      }
      cur = this.nodes.get(cur[side]);
    }
  }

  /** Run an operation and return the frames it produced. */
  #record(fn) {
    this.frames = [];
    fn();
    return this.frames;
  }

  insert(value) {
    return this.#record(() => {
      if (this.root === null) {
        const node = this.#make(value);
        this.root = node.id;
        this.#snap(1, `The tree is empty, so ${value} becomes the root.`, { [node.id]: 'new' });
        return;
      }
      let cur = this.nodes.get(this.root);
      const path = {};
      for (;;) {
        path[cur.id] = 'path';
        if (value === cur.value) {
          this.#snap(3, `${value} is already in the tree. A BST normally stores each value once, so nothing changes.`, { ...path, [cur.id]: 'found' });
          return;
        }
        const goLeft = value < cur.value;
        this.#snap(goLeft ? 2 : 3, `${value} ${goLeft ? '<' : '>'} ${cur.value}, so go ${goLeft ? 'left' : 'right'}.`, { ...path, [cur.id]: 'compare' });
        const side = goLeft ? 'left' : 'right';
        if (cur[side] === null) {
          const node = this.#make(value);
          cur[side] = node.id;
          this.#snap(1, `Empty spot found. Insert ${value} as the ${side} child of ${cur.value}.`, { ...path, [node.id]: 'new' });
          return;
        }
        cur = this.nodes.get(cur[side]);
      }
    });
  }

  search(value) {
    return this.#record(() => {
      let id = this.root;
      const path = {};
      let steps = 0;
      while (id !== null) {
        const cur = this.nodes.get(id);
        steps++;
        if (value === cur.value) {
          this.#snap(6, `Found ${value} after ${steps} comparison${steps > 1 ? 's' : ''}.`, { ...path, [id]: 'found' });
          return;
        }
        const goLeft = value < cur.value;
        this.#snap(goLeft ? 7 : 8, `${value} ${goLeft ? '<' : '>'} ${cur.value}, so the value can only be in the ${goLeft ? 'left' : 'right'} subtree.`, {
          ...path,
          [id]: 'compare',
        });
        path[id] = 'path';
        id = goLeft ? cur.left : cur.right;
      }
      this.#snap(5, `Reached an empty spot, so ${value} is not in the tree.`, path);
    });
  }

  delete(value) {
    return this.#record(() => {
      let parent = null;
      let id = this.root;
      const path = {};
      while (id !== null && this.nodes.get(id).value !== value) {
        const cur = this.nodes.get(id);
        const goLeft = value < cur.value;
        this.#snap(10, `Looking for ${value}: ${value} ${goLeft ? '<' : '>'} ${cur.value}, go ${goLeft ? 'left' : 'right'}.`, { ...path, [id]: 'compare' });
        path[id] = 'path';
        parent = cur;
        id = goLeft ? cur.left : cur.right;
      }
      if (id === null) {
        this.#snap(10, `${value} isn't in the tree, so there's nothing to delete.`, path);
        return;
      }
      const target = this.nodes.get(id);
      this.#snap(10, `Found ${value}.`, { ...path, [id]: 'remove' });

      if (target.left !== null && target.right !== null) {
        // Two children: find the smallest value in the right subtree.
        let succParent = target;
        let succ = this.nodes.get(target.right);
        const hl = { [id]: 'remove', [succ.id]: 'compare' };
        this.#snap(12, `${value} has two children. Find its in-order successor: go right once, then left as far as possible.`, hl);
        while (succ.left !== null) {
          succParent = succ;
          succ = this.nodes.get(succ.left);
          this.#snap(12, `Keep going left… ${succ.value}`, { [id]: 'remove', [succ.id]: 'compare' });
        }
        this.#snap(12, `The successor is ${succ.value}. Copy it into the node holding ${value}.`, { [id]: 'remove', [succ.id]: 'found' });
        target.value = succ.value;
        this.#snap(13, `Now remove the old ${succ.value} node. It has at most one child (on the right).`, { [id]: 'new', [succ.id]: 'remove' });
        this.#replace(succParent, succ, succ.right);
        this.#snap(-1, `Done. ${value} was deleted and the tree is still a valid BST.`, { [id]: 'new' });
        return;
      }

      const child = target.left ?? target.right;
      this.#replace(parent, target, child);
      this.#snap(
        11,
        child === null ? `${value} was a leaf, so just remove it.` : `${value} had one child, which moves up to take its place.`,
        child ? { [child]: 'new' } : {},
      );
    });
  }

  #replace(parent, node, childId) {
    if (parent === null) this.root = childId;
    else if (parent.left === node.id) parent.left = childId;
    else parent.right = childId;
    this.nodes.delete(node.id);
  }

  /** In-order, pre-order, post-order or level-order traversal, one frame per visit. */
  traverse(order) {
    return this.#record(() => {
      const out = [];
      const visited = {};
      const visit = (id) => {
        const node = this.nodes.get(id);
        out.push(node.value);
        visited[id] = 'path';
        this.#snap(-1, `Visit ${node.value}.`, { ...visited, [id]: 'found' }, { output: [...out] });
      };
      const walk = (id) => {
        if (id === null) return;
        const n = this.nodes.get(id);
        if (order === 'pre') visit(id);
        walk(n.left);
        if (order === 'in') visit(id);
        walk(n.right);
        if (order === 'post') visit(id);
      };
      if (order === 'level') {
        const queue = this.root === null ? [] : [this.root];
        while (queue.length) {
          const id = queue.shift();
          visit(id);
          const n = this.nodes.get(id);
          if (n.left !== null) queue.push(n.left);
          if (n.right !== null) queue.push(n.right);
        }
      } else {
        walk(this.root);
      }
      const names = { in: 'In-order', pre: 'Pre-order', post: 'Post-order', level: 'Level-order' };
      this.#snap(
        -1,
        `${names[order]} traversal: ${out.join(', ') || '(empty tree)'}.${order === 'in' ? ' Notice that in-order always comes out sorted.' : ''}`,
        visited,
        { output: out },
      );
    });
  }

  /** A single frame showing the tree as it is now. */
  idle(message = 'Type a value and choose an operation.') {
    return this.#record(() => this.#snap(-1, message));
  }

  inorder() {
    const out = [];
    const walk = (id) => {
      if (id === null) return;
      const n = this.nodes.get(id);
      walk(n.left);
      out.push(n.value);
      walk(n.right);
    };
    walk(this.root);
    return out;
  }

  height(id = this.root) {
    if (id === null) return 0;
    const n = this.nodes.get(id);
    return 1 + Math.max(this.height(n.left), this.height(n.right));
  }
}

/**
 * Lay a tree snapshot out for drawing: x is the node's in-order index (so the
 * picture is always sorted left to right), y is its depth.
 */
export function layoutTree(tree) {
  const byId = new Map(tree.nodes.map((n) => [n.id, n]));
  const pos = new Map();
  let x = 0;
  let maxDepth = 0;
  const walk = (id, depth) => {
    if (id === null || id === undefined) return;
    const n = byId.get(id);
    walk(n.left, depth + 1);
    pos.set(id, { x: x++, y: depth });
    maxDepth = Math.max(maxDepth, depth);
    walk(n.right, depth + 1);
  };
  walk(tree.root, 0);
  return { pos, width: x, depth: maxDepth + 1 };
}
