// Revision notes for core CS modules. Each topic has notes (markdown),
// self-check flashcards, a quiz and optionally an embedded interactive tool.

export const TOPICS = [
  {
    id: 'databases',
    title: 'Databases',
    icon: 'database',
    blurb: 'Relational model, keys, SQL joins, normalisation, transactions and indexes.',
    minutes: 25,
    tool: 'joins',
    body: `
## The relational model

A relational database stores data in **tables** (relations). Each row is a **tuple** and each column an **attribute** with a type. Tables are linked by values, not pointers.

| Term | Meaning |
| --- | --- |
| Primary key | Column(s) that uniquely identify each row, e.g. \`student_id\` |
| Foreign key | A column that refers to a primary key in another table, e.g. \`enrolments.student_id\` |
| Candidate key | Any minimal set of columns that could be the primary key |
| Composite key | A key made of more than one column, e.g. (\`student_id\`, \`module\`) |

**Referential integrity** means every foreign key value must exist in the table it points to (or be NULL). The database enforces it, for example by refusing to delete a student who still has enrolments, or by cascading the delete.

## SQL in five lines

\`\`\`sql
SELECT name, COUNT(*) AS modules      -- what to return
FROM students s
JOIN enrolments e ON s.student_id = e.student_id
WHERE e.year = 2                      -- filter rows
GROUP BY name                         -- one row per group
HAVING COUNT(*) > 1                   -- filter groups
ORDER BY modules DESC;
\`\`\`

The logical order of evaluation is **FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT → ORDER BY**. That's why you can't use a \`SELECT\` alias in \`WHERE\`.

## Joins

Use the playground below to compare the four joins on the same two tables. The key idea: an **inner** join keeps only matching rows; **outer** joins keep unmatched rows from one or both sides and fill the gaps with \`NULL\`.

## Normalisation

Normalisation removes **redundancy**, which causes *update anomalies*: change a lecturer's email in one row but not the other ten, and the data contradicts itself.

| Normal form | Rule |
| --- | --- |
| **1NF** | Atomic values: no lists in a cell, no repeating groups |
| **2NF** | 1NF, and every non-key column depends on the **whole** key (no partial dependency on part of a composite key) |
| **3NF** | 2NF, and non-key columns depend **only** on the key (no transitive dependency like \`student → postcode → city\`) |
| **BCNF** | For every dependency X → Y, X is a superkey |

A memory aid for 3NF: every non-key attribute depends on *the key, the whole key, and nothing but the key*.

> [!tip] Denormalising on purpose
> Read-heavy systems (analytics, reporting) sometimes denormalise to avoid expensive joins. That's a deliberate trade-off, not a mistake.

## Transactions and ACID

A **transaction** groups operations so they succeed or fail together, like moving money between two accounts.

- **Atomicity**: all or nothing. A crash halfway rolls everything back.
- **Consistency**: constraints (keys, checks) hold before and after.
- **Isolation**: concurrent transactions don't see each other's half-finished work.
- **Durability**: once committed, it survives a crash (write-ahead log).

## Isolation levels and anomalies

| Level | Dirty read | Non-repeatable read | Phantom read |
| --- | --- | --- | --- |
| Read uncommitted | possible | possible | possible |
| Read committed | – | possible | possible |
| Repeatable read | – | – | possible |
| Serializable | – | – | – |

Stronger isolation means fewer anomalies but more locking or aborted transactions.

## Indexes

Without an index, \`WHERE email = 'x'\` scans every row: O(n). A **B-tree index** keeps the column sorted in a shallow, wide tree, so lookups are O(log n), and range queries (\`BETWEEN\`, \`ORDER BY\`) are fast too. The cost: extra storage, and every \`INSERT\`/\`UPDATE\` must also update the index.

Index columns you **filter, join or sort on often**. Don't index everything.
`,
    check: [
      {
        q: 'What is the difference between a primary key and a foreign key?',
        a: 'A primary key uniquely identifies rows in its own table. A foreign key is a column whose values must match a primary key in another table, linking the two.',
      },
      {
        q: 'State the three normal forms in one sentence each.',
        a: '1NF: atomic values, no repeating groups. 2NF: no non-key column depends on only part of a composite key. 3NF: no non-key column depends on another non-key column.',
      },
      {
        q: "Why can't you use a SELECT alias in WHERE?",
        a: "WHERE is evaluated before SELECT, so the alias doesn't exist yet. You can usually use it in ORDER BY.",
      },
      { q: 'What does the A in ACID guarantee?', a: 'Atomicity: a transaction either completes fully or has no effect at all.' },
      { q: 'What is a dirty read?', a: "Reading data written by another transaction that hasn't committed yet, and might still roll back." },
      {
        q: 'When does an index slow things down?',
        a: 'On writes. Every INSERT, UPDATE and DELETE must also update each index on the table. Indexes also use extra storage.',
      },
    ],
    quiz: [
      {
        q: 'A LEFT JOIN from students to enrolments returns…',
        options: ['Only students with enrolments', 'Every student, with NULLs where there is no enrolment', 'Every enrolment', 'The Cartesian product'],
        answer: 1,
        explain: 'All rows from the left table, matched where possible.',
      },
      {
        q: 'A table has key (student_id, module) and a column student_name. Which normal form does it break?',
        options: ['1NF', '2NF', '3NF', 'None'],
        answer: 1,
        explain: 'student_name depends on only part of the composite key: a partial dependency.',
      },
      {
        q: 'Which clause filters groups after aggregation?',
        options: ['WHERE', 'HAVING', 'ORDER BY', 'LIMIT'],
        answer: 1,
        explain: 'WHERE filters rows before grouping; HAVING filters the groups.',
      },
      {
        q: 'Which isolation level prevents phantom reads?',
        options: ['Read committed', 'Repeatable read', 'Serializable', 'Read uncommitted'],
        answer: 2,
        explain: 'Only serializable prevents all three classic anomalies.',
      },
      {
        q: 'A B-tree index makes an equality lookup roughly…',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
        answer: 1,
        explain: 'It is a balanced search tree with a very high branching factor.',
      },
    ],
  },
  {
    id: 'operating-systems',
    title: 'Operating systems',
    icon: 'cpu',
    blurb: 'Processes and threads, CPU scheduling, synchronisation, deadlock and virtual memory.',
    minutes: 25,
    tool: 'scheduler',
    body: `
## Processes and threads

A **process** is a running program with its own **address space** (code, data, heap, stack), open files and other resources. A **thread** is a sequence of execution *inside* a process. Threads of the same process share memory and files, but each has its own stack and registers.

| | Process | Thread |
| --- | --- | --- |
| Memory | Separate | Shared with other threads |
| Creation cost | High | Low |
| Communication | IPC (pipes, sockets, shared memory) | Shared variables (needs locking) |
| A crash affects | That process | The whole process |

The OS keeps a **process control block (PCB)** for each process: its state, registers, memory info and open files. Switching the CPU between processes is a **context switch**: save one PCB, load another. It's pure overhead.

## Process states

\`\`\`text
 new → ready ⇄ running → terminated
          ↑        ↓
          └─ waiting (I/O)
\`\`\`

## CPU scheduling

The scheduler decides which ready process runs next. Try the simulator below with the same processes under each algorithm and watch the average waiting time change.

| Algorithm | Preemptive? | Notes |
| --- | --- | --- |
| FCFS | No | Simple; short jobs stuck behind long ones (the **convoy effect**) |
| SJF | No | Optimal average waiting time *if* you know burst lengths |
| SRTF | Yes | Preemptive SJF; even better average, but long jobs can **starve** |
| Round robin | Yes | Each process gets a time **quantum**; fair, good response time |
| Priority | Either | Starvation risk, fixed by **ageing** (raise priority over time) |

Key measures: **turnaround** = completion − arrival, **waiting** = turnaround − burst, **response** = first run − arrival.

> [!tip] Choosing the quantum
> Too small and the CPU spends its time context switching. Too large and round robin behaves like FCFS. A common rule: most CPU bursts should fit in one quantum.

## Synchronisation

When threads share data, a **race condition** can happen: the result depends on timing. \`count++\` is really load, add and store, and two threads can interleave those steps and lose an update.

- A **critical section** is code that accesses shared data.
- A **mutex** (lock) lets one thread in at a time.
- A **semaphore** is a counter: \`wait()\` decrements (and blocks at 0), \`signal()\` increments. A binary semaphore acts like a mutex; a counting semaphore can guard a pool of N resources.

## Deadlock

Two threads each hold one lock and wait for the other's: neither can ever continue. All four **Coffman conditions** must hold for deadlock:

1. **Mutual exclusion**: resources can't be shared.
2. **Hold and wait**: a thread holds one resource while waiting for another.
3. **No preemption**: resources can't be taken away.
4. **Circular wait**: a cycle of threads, each waiting for the next.

Break any one and deadlock is impossible. The most practical fix is to **always acquire locks in the same global order**, which prevents circular wait. The **Banker's algorithm** avoids deadlock by only granting requests that leave the system in a safe state.

## Memory: paging and virtual memory

Each process sees a **virtual address space** as if it had the machine to itself. The **MMU** translates virtual to physical addresses using a **page table**: virtual memory is split into fixed-size **pages** (often 4 KB) mapped onto physical **frames**.

- Paging removes **external fragmentation** (any free frame will do).
- A **TLB** caches recent translations, because walking the page table on every access would be slow.
- If a page isn't in RAM, a **page fault** occurs and the OS loads it from disk. Too many page faults is **thrashing**.

Page replacement policies: **FIFO** (simple, suffers *Bélády's anomaly*), **LRU** (evict the least recently used, a good approximation of optimal), and **Optimal** (evict the page used furthest in the future, impossible in practice but a useful benchmark).
`,
    check: [
      {
        q: 'What do threads in the same process share, and what do they not?',
        a: 'They share the address space (heap, globals, code) and open files. Each thread has its own stack, registers and program counter.',
      },
      {
        q: 'Define turnaround time and waiting time.',
        a: 'Turnaround = completion − arrival. Waiting = turnaround − burst (time spent ready but not running).',
      },
      { q: 'What is the convoy effect?', a: 'Under FCFS, short processes get stuck waiting behind one long process, raising the average waiting time.' },
      { q: 'List the four conditions for deadlock.', a: 'Mutual exclusion, hold and wait, no preemption, circular wait.' },
      { q: 'What does a TLB do?', a: "It caches recent virtual-to-physical page translations so most memory accesses don't need a full page-table lookup." },
      { q: 'Why is count++ not thread-safe?', a: 'It is a read, an add and a write. Two threads can both read the same old value, and one increment is lost.' },
    ],
    quiz: [
      {
        q: 'Which scheduling algorithm can starve long jobs?',
        options: ['FCFS', 'Round robin', 'SRTF', 'None of them'],
        answer: 2,
        explain: 'A steady stream of short jobs keeps preempting the long one.',
      },
      {
        q: 'Lock ordering prevents deadlock by removing which condition?',
        options: ['Mutual exclusion', 'Hold and wait', 'No preemption', 'Circular wait'],
        answer: 3,
        explain: 'If everyone acquires locks in the same order, no cycle can form.',
      },
      {
        q: 'Round robin with a huge quantum behaves like…',
        options: ['SJF', 'FCFS', 'Priority', 'SRTF'],
        answer: 1,
        explain: 'Every process finishes within its first quantum, in arrival order.',
      },
      {
        q: 'What happens on a page fault?',
        options: ['The process is killed', 'The OS loads the missing page from disk into a frame', 'The TLB is cleared', 'The CPU halts'],
        answer: 1,
        explain: 'It is a normal event: the page is brought in and the instruction retried.',
      },
      {
        q: 'A semaphore initialised to 3 can be used to…',
        options: ['Allow up to 3 threads to use a resource pool at once', 'Run 3 processes in sequence', 'Count page faults', 'Prevent all concurrency'],
        answer: 0,
        explain: 'A counting semaphore guards N identical resources.',
      },
    ],
  },
  {
    id: 'networks',
    title: 'Computer networks',
    icon: 'globe',
    blurb: 'Layers, TCP vs UDP, IP addressing and subnets, DNS and HTTP.',
    minutes: 20,
    tool: 'network',
    body: `
## Layers

Networks are built in **layers**. Each one uses the layer below and offers a service to the layer above. The **OSI model** has 7 layers; the internet actually runs on the simpler **TCP/IP model**.

| OSI | TCP/IP | Examples | Unit |
| --- | --- | --- | --- |
| 7 Application, 6 Presentation, 5 Session | Application | HTTP, DNS, SMTP, TLS | Message |
| 4 Transport | Transport | TCP, UDP | Segment / datagram |
| 3 Network | Internet | IP, ICMP | Packet |
| 2 Data link, 1 Physical | Link | Ethernet, Wi-Fi | Frame / bits |

Each layer adds its own header on the way down (**encapsulation**) and strips it on the way up. The **Network lab** animates this step by step.

## TCP vs UDP

| | TCP | UDP |
| --- | --- | --- |
| Connection | Handshake first (SYN, SYN-ACK, ACK) | None, just send |
| Reliability | Acknowledgements, retransmission, ordering | Best effort: may lose, duplicate or reorder |
| Flow / congestion control | Yes | No |
| Header | 20+ bytes | 8 bytes |
| Used by | Web (HTTP/1.1, HTTP/2), email, SSH | DNS, video calls, games, QUIC (HTTP/3) |

Pick UDP when **late data is useless** (a voice packet from 2 seconds ago) or when the application wants to handle reliability itself.

## IP addresses and subnets

An IPv4 address is 32 bits, written as four bytes: \`192.168.1.23\`. **CIDR** notation \`/24\` says how many leading bits are the **network** part; the rest identify the **host**.

For \`192.168.1.23/24\`:

- mask \`255.255.255.0\`, network \`192.168.1.0\`, broadcast \`192.168.1.255\`
- usable hosts: 2⁸ − 2 = **254** (the network and broadcast addresses are reserved)

Private ranges (not routed on the internet, hence NAT): \`10.0.0.0/8\`, \`172.16.0.0/12\`, \`192.168.0.0/16\`. Use the **subnet calculator** in the Network lab to practise; it shows the binary, which is where subnetting finally clicks.

## Routing

Routers forward packets hop by hop using a **routing table** and the **longest prefix match**: the most specific matching route wins. Inside an organisation, **OSPF** uses Dijkstra's algorithm to compute shortest paths. Between organisations, **BGP** exchanges routes based on policy.

## DNS

DNS maps names to addresses through a hierarchy: **root → TLD (.com) → authoritative** server. Your resolver walks the hierarchy and caches answers for their **TTL**.

Common record types: **A** (IPv4), **AAAA** (IPv6), **CNAME** (alias), **MX** (mail server), **NS** (name server), **TXT** (arbitrary text, often for verification).

## HTTP

HTTP is a request/response protocol. **Methods**: GET (read), POST (create), PUT/PATCH (update), DELETE. **Status codes**: 2xx success, 3xx redirect, 4xx client error (404 not found, 403 forbidden), 5xx server error.

HTTP is **stateless**. Each request stands alone, so sessions use **cookies** or tokens. HTTPS is HTTP over **TLS**, which adds encryption, integrity and server authentication via certificates.
`,
    check: [
      { q: 'Name the four TCP/IP layers from top to bottom.', a: 'Application, Transport, Internet (Network), Link.' },
      { q: 'How many usable hosts are in a /26?', a: '2⁶ − 2 = 62.' },
      {
        q: 'Why does DNS normally use UDP?',
        a: 'Queries and answers are small and need to be fast. A handshake would double the latency, and the client can simply retry. Large responses fall back to TCP.',
      },
      {
        q: 'What is the longest prefix match?',
        a: 'When several routes match a destination, the router uses the most specific one (the one with the longest prefix, e.g. /24 beats /16).',
      },
      { q: 'What does a 3xx status code mean?', a: 'A redirection: the resource is somewhere else (e.g. 301 Moved Permanently, 302 Found).' },
    ],
    quiz: [
      {
        q: 'Which transport protocol suits a live video call best?',
        options: ['TCP', 'UDP'],
        answer: 1,
        explain: 'Retransmitting late frames is pointless; low latency matters more.',
      },
      {
        q: 'What is the network address of 10.0.0.77/27?',
        options: ['10.0.0.0', '10.0.0.64', '10.0.0.77', '10.0.0.96'],
        answer: 1,
        explain: '/27 blocks are 32 addresses: 64–95 contains 77.',
      },
      {
        q: 'Which DNS record type maps a name to an IPv6 address?',
        options: ['A', 'AAAA', 'MX', 'CNAME'],
        answer: 1,
        explain: 'AAAA is the IPv6 equivalent of an A record.',
      },
      {
        q: "Which routing protocol is built on Dijkstra's algorithm?",
        options: ['BGP', 'OSPF', 'DNS', 'ARP'],
        answer: 1,
        explain: 'OSPF is a link-state protocol: each router runs Dijkstra on the network map.',
      },
      {
        q: 'HTTP is stateless. How do sites remember you are logged in?',
        options: ['Your IP address', 'Cookies or tokens sent with each request', 'TCP keeps state', 'DNS'],
        answer: 1,
        explain: 'The session ID travels in a cookie or an Authorization header.',
      },
    ],
  },
  {
    id: 'complexity',
    title: 'Complexity cheat sheet',
    icon: 'bolt',
    blurb: 'Big-O of every common data structure and algorithm, all on one page.',
    minutes: 10,
    tool: 'growth',
    body: `
## Data structures

| Structure | Access | Search | Insert | Delete | Notes |
| --- | --- | --- | --- | --- | --- |
| Array | O(1) | O(n) | O(n) | O(n) | Append is O(1) amortised |
| Linked list | O(n) | O(n) | O(1)* | O(1)* | *given a pointer to the spot |
| Stack / queue | – | O(n) | O(1) | O(1) | Top/front only |
| Hash table | – | O(1) avg | O(1) avg | O(1) avg | O(n) worst with bad hashing |
| BST (balanced) | – | O(log n) | O(log n) | O(log n) | AVL, red–black |
| BST (unbalanced) | – | O(n) worst | O(n) worst | O(n) worst | Sorted inserts → a chain |
| Binary heap | O(1) min/max | O(n) | O(log n) | O(log n) | Priority queues |
| Trie | – | O(k) | O(k) | O(k) | k = key length |

## Sorting

| Algorithm | Best | Average | Worst | Space | Stable |
| --- | --- | --- | --- | --- | --- |
| Bubble | O(n) | O(n²) | O(n²) | O(1) | Yes |
| Selection | O(n²) | O(n²) | O(n²) | O(1) | No |
| Insertion | O(n) | O(n²) | O(n²) | O(1) | Yes |
| Merge | O(n log n) | O(n log n) | O(n log n) | O(n) | Yes |
| Quick | O(n log n) | O(n log n) | O(n²) | O(log n) | No |
| Heap | O(n log n) | O(n log n) | O(n log n) | O(1) | No |
| Counting | O(n + k) | O(n + k) | O(n + k) | O(k) | Yes |

Comparison sorts can't beat **O(n log n)** in the worst case. Counting and radix sort get around this by not comparing, but only work on integers in a known range.

## Graphs (V vertices, E edges)

| Algorithm | Time | Use |
| --- | --- | --- |
| BFS / DFS | O(V + E) | Traversal, unweighted shortest path (BFS) |
| Dijkstra (binary heap) | O((V + E) log V) | Shortest paths, non-negative weights |
| Bellman–Ford | O(V · E) | Shortest paths with negative weights |
| Floyd–Warshall | O(V³) | All pairs shortest paths |
| Kruskal / Prim | O(E log V) | Minimum spanning tree |
| Topological sort | O(V + E) | Ordering a DAG |

## Recurrences you'll meet

| Recurrence | Solution | Example |
| --- | --- | --- |
| T(n) = T(n/2) + O(1) | O(log n) | Binary search |
| T(n) = 2T(n/2) + O(n) | O(n log n) | Merge sort |
| T(n) = T(n − 1) + O(n) | O(n²) | Quick sort, worst case |
| T(n) = 2T(n − 1) + O(1) | O(2ⁿ) | Naive recursive Fibonacci |

The **master theorem** solves T(n) = aT(n/b) + f(n) by comparing f(n) with n^(log_b a). If the recursion dominates, the answer is O(n^(log_b a)); if they're equal, multiply by log n; if f(n) dominates, it's O(f(n)).
`,
    check: [
      {
        q: 'What is the worst-case lookup in a hash table, and when does it happen?',
        a: 'O(n), when many keys collide into the same bucket (bad hash function or adversarial input).',
      },
      { q: 'Which O(n log n) sort is stable?', a: 'Merge sort. Quick sort and heap sort are not.' },
      { q: 'Solve T(n) = 2T(n/2) + O(n).', a: 'O(n log n): log n levels, O(n) work per level.' },
      { q: 'When would you use Bellman–Ford instead of Dijkstra?', a: 'When the graph has negative edge weights (it can also detect negative cycles).' },
    ],
    quiz: [
      {
        q: 'Appending to a dynamic array is…',
        options: ['Always O(n)', 'O(1) amortised', 'O(log n)', 'O(n log n)'],
        answer: 1,
        explain: 'Occasional O(n) resizes average out to O(1) per append.',
      },
      {
        q: 'Which has the best worst-case sorting time and O(1) extra space?',
        options: ['Quick sort', 'Merge sort', 'Heap sort', 'Insertion sort'],
        answer: 2,
        explain: 'O(n log n) guaranteed, in place.',
      },
      { q: 'Finding the minimum in a min-heap costs…', options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], answer: 0, explain: 'It is always at the root.' },
      {
        q: 'All-pairs shortest paths on a small dense graph: which algorithm?',
        options: ['BFS', 'Floyd–Warshall', 'Kruskal', 'Binary search'],
        answer: 1,
        explain: 'O(V³) and very simple to implement.',
      },
    ],
  },
  {
    id: 'software-engineering',
    title: 'Software engineering',
    icon: 'code',
    blurb: 'OOP principles, SOLID, design patterns, testing, Git and agile.',
    minutes: 20,
    tool: null,
    body: `
## The four pillars of OOP

- **Encapsulation**: keep an object's data private and expose behaviour through methods. Other code can't put it into an invalid state.
- **Abstraction**: show what something does, hide how. You call \`list.sort()\` without caring which algorithm runs.
- **Inheritance**: a subclass reuses and extends a parent class (*is-a*).
- **Polymorphism**: code written against a parent type works with any subtype; the right method is chosen at runtime.

> [!tip] Composition over inheritance
> Deep inheritance trees get brittle. Building objects from smaller parts (*has-a*) is usually more flexible.

## SOLID

| Principle | In one line |
| --- | --- |
| **S**ingle responsibility | A class should have one reason to change |
| **O**pen/closed | Open for extension, closed for modification |
| **L**iskov substitution | Subtypes must be usable anywhere the parent is expected |
| **I**nterface segregation | Many small, specific interfaces beat one big one |
| **D**ependency inversion | Depend on abstractions, not concrete classes |

The classic Liskov violation: \`Square extends Rectangle\`. Code that sets width and height independently breaks for a square.

## Design patterns worth knowing

| Pattern | Type | Idea |
| --- | --- | --- |
| Singleton | Creational | Exactly one instance (use sparingly: it's global state) |
| Factory | Creational | A method decides which class to instantiate |
| Builder | Creational | Construct complex objects step by step |
| Adapter | Structural | Wrap an interface so it fits another |
| Decorator | Structural | Add behaviour by wrapping, not subclassing |
| Observer | Behavioural | Subscribers get notified of changes (event listeners) |
| Strategy | Behavioural | Swap algorithms behind one interface (this app's sorts!) |

## Testing

The **testing pyramid**: many fast **unit tests**, fewer **integration tests**, and a handful of slow **end-to-end** tests.

- A good unit test is **fast, isolated, repeatable and self-checking**.
- **Arrange, act, assert** gives every test the same simple shape.
- **TDD**: write a failing test, make it pass, refactor (*red, green, refactor*).
- Coverage tells you what *isn't* tested; 100% coverage doesn't mean correct.

Black-box testing uses **equivalence partitions** (one value per class of input) and **boundary values** (0, 1, max, max + 1). That's where most off-by-one bugs live.

## Git workflow

\`\`\`text
git switch -c feature/login     # branch per feature
git add -p                      # stage carefully
git commit -m "Add login form"  # small, focused commits
git push -u origin feature/login
# open a pull request → code review → CI passes → merge
\`\`\`

Write commit messages in the imperative ("Add", "Fix", "Refactor") and keep each commit about one thing. Your future self, and anyone reviewing your GitHub, will thank you.

## Process: waterfall vs agile

**Waterfall** runs requirements → design → build → test → deploy in sequence. It's predictable, but feedback comes late. **Agile** (Scrum, Kanban) delivers small increments in short **sprints**, with stand-ups, reviews and retrospectives, so the team can change direction as it learns.
`,
    check: [
      {
        q: 'Explain the Liskov substitution principle with an example.',
        a: 'A subtype must work anywhere its parent is expected. Square extending Rectangle breaks it: setting the width of a "rectangle" unexpectedly changes the height.',
      },
      { q: 'Which design pattern do event listeners implement?', a: 'Observer. Subscribers register with a subject and are notified when it changes.' },
      { q: 'What are boundary values for an input that accepts 1–100?', a: '0, 1, 100 and 101 (just outside, on, and just inside each edge).' },
      {
        q: 'What are the three steps of TDD?',
        a: 'Red (write a failing test), green (make it pass simply), refactor (clean up with the test as a safety net).',
      },
    ],
    quiz: [
      {
        q: 'Which SOLID principle says "depend on abstractions"?',
        options: ['Single responsibility', 'Open/closed', 'Dependency inversion', 'Interface segregation'],
        answer: 2,
        explain: 'High-level code should depend on interfaces, not concrete implementations.',
      },
      {
        q: 'You want to add logging to an object without changing its class. Which pattern?',
        options: ['Singleton', 'Decorator', 'Factory', 'Builder'],
        answer: 1,
        explain: 'A decorator wraps the object and adds behaviour.',
      },
      {
        q: 'The testing pyramid suggests having the most of which kind of test?',
        options: ['End-to-end', 'Manual', 'Unit', 'Integration'],
        answer: 2,
        explain: 'Unit tests are fast and cheap, so they form the wide base.',
      },
      {
        q: 'Swapping between sorting algorithms behind one interface is which pattern?',
        options: ['Observer', 'Adapter', 'Strategy', 'Singleton'],
        answer: 2,
        explain: 'Strategy encapsulates interchangeable algorithms.',
      },
    ],
  },
];

export const topicById = new Map(TOPICS.map((t) => [t.id, t]));
