"""Modular RAG Knowledge Base & Retrieval Service for Reverse Classroom.

Stores authoritative educational documents in MongoDB (`reverse_classroom_kb`)
with subject, topic, source, and rubric concept metadata, and also queries
the existing `debug_knowledge_base` when relevant (e.g., Node.js, Express,
FastAPI, MongoDB). Uses BM25/TF-IDF + metadata boosting so only the most
relevant chunks are passed to Groq, strictly separated from chat history.
"""
from __future__ import annotations

import math
import re
from collections import Counter
from typing import Any, Dict, List, Optional

from app.reverse_classroom.catalog import normalize_topic_slug

_TOKEN_RE = re.compile(r"[a-z0-9_+$]+")
_STOPWORDS = {
    "the", "and", "for", "with", "that", "this", "from", "are", "was", "were",
    "have", "has", "not", "but", "you", "your", "can", "use", "using", "when",
    "into", "must", "should", "will", "how", "why", "what", "which", "all",
    "also", "they", "them", "their", "then", "than", "each", "only", "more",
}


def _tokenize(text: str) -> List[str]:
    tokens = _TOKEN_RE.findall((text or "").lower())
    return [t for t in tokens if len(t) > 1 and t not in _STOPWORDS]


REVERSE_CLASSROOM_KB_DOCS: List[Dict[str, Any]] = [
    # --- Data Structures & Algorithms ---
    {
        "id": "rc-dsa-arrays",
        "title": "Arrays: Contiguous Memory, Indexing, and Operations",
        "subject": "Data Structures and Algorithms",
        "topic": "Arrays",
        "doc_type": "concept_guide",
        "source": "CLRS / Standard DSA Reference",
        "rubric_concepts": [
            "contiguous memory allocation",
            "O(1) random access via index arithmetic",
            "O(n) insertion and deletion shifting cost",
            "static vs dynamic array resizing (amortized O(1) append)",
        ],
        "content": (
            "An array stores elements of the same type in contiguous memory locations. Because addresses are "
            "contiguous (base_address + index * element_size), random access by index is O(1). "
            "Inserting or deleting in the middle requires shifting subsequent elements, costing O(n) time. "
            "Dynamic arrays (like Python list or JS Array) double capacity on overflow, giving amortized O(1) push."
        ),
    },
    {
        "id": "rc-dsa-strings",
        "title": "Strings: Immutability, Encoding, and Common Algorithms",
        "subject": "Data Structures and Algorithms",
        "topic": "Strings",
        "doc_type": "concept_guide",
        "source": "Standard Language & DSA Reference",
        "rubric_concepts": [
            "character encoding (ASCII / UTF-8)",
            "string immutability in JS/Python/Java",
            "O(n^2) naive concatenation vs StringBuilder/join O(n)",
            "palindromes, anagrams, and frequency maps",
        ],
        "content": (
            "In JavaScript, Python, and Java, strings are immutable: modifying a character creates a new string. "
            "Repeatedly concatenating inside a loop can cost O(n^2) time and memory; joining an array of parts "
            "or using a buffer achieves O(n). Common string patterns include character frequency counting, "
            "two-pointer palindrome checks, and sliding window substring matching."
        ),
    },
    {
        "id": "rc-dsa-binary-search",
        "title": "Binary Search: Preconditions, Loop Invariants, and Complexity",
        "subject": "Data Structures and Algorithms",
        "topic": "Binary Search",
        "doc_type": "concept_guide",
        "source": "CLRS / Algorithm Design Manual",
        "rubric_concepts": [
            "sorted or monotonic search space precondition",
            "halving the search space via mid comparison",
            "O(log n) time complexity and O(1) iterative space",
            "mid calculation overflow prevention and boundary updates (low = mid + 1, high = mid - 1)",
            "edge cases: empty array, target not found, duplicates (lower/upper bound)",
        ],
        "content": (
            "Binary search finds a target in a sorted array (or monotonic function) by comparing the target to "
            "the middle element. If target == arr[mid], return mid. If target < arr[mid], discard the right half "
            "(high = mid - 1); otherwise discard the left half (low = mid + 1). Because each step halves the "
            "remaining candidates, worst-case time is O(log n) and iterative space is O(1). Avoid integer overflow "
            "with mid = low + (high - low) // 2. Edge cases include empty arrays, single-element arrays, and duplicates."
        ),
    },
    {
        "id": "rc-dsa-sorting",
        "title": "Sorting Algorithms: Comparison Sorts, Stability, and Trade-offs",
        "subject": "Data Structures and Algorithms",
        "topic": "Sorting Algorithms",
        "doc_type": "concept_guide",
        "source": "CLRS Sorting Reference",
        "rubric_concepts": [
            "O(n^2) simple sorts (Bubble, Insertion, Selection) vs O(n log n) (Merge, Quick, Heap)",
            "divide-and-conquer in Merge Sort vs Quick Sort",
            "stability (preserving relative order of equal keys)",
            "space complexity: Merge Sort O(n) vs Quick Sort O(log n) stack vs in-place",
        ],
        "content": (
            "Comparison-based sorting has an Omega(n log n) lower bound. Insertion Sort is O(n^2) worst-case "
            "but O(n) on nearly-sorted data and stable. Merge Sort guarantees O(n log n) time and stability using "
            "O(n) extra space. Quick Sort averages O(n log n) in-place (O(log n) recursion stack) with good cache "
            "locality, though poor pivot choice degrades it to O(n^2)."
        ),
    },
    {
        "id": "rc-dsa-two-pointers",
        "title": "Two Pointers Pattern: Converging and Same-Direction Pointers",
        "subject": "Data Structures and Algorithms",
        "topic": "Two Pointers",
        "doc_type": "concept_guide",
        "source": "DSA Pattern Reference",
        "rubric_concepts": [
            "reducing O(n^2) nested loops to O(n) linear pass",
            "opposite-ends pointers on sorted arrays (e.g., Two Sum sorted)",
            "fast/slow pointers for in-place deduplication or cycle detection",
            "invariant justifying why skipped pairs cannot be valid",
        ],
        "content": (
            "The Two Pointers technique uses two indices to traverse a data structure in O(n) time and O(1) space. "
            "Opposite-end pointers (left=0, right=n-1) work on sorted arrays (e.g., pair sum, container with most water) "
            "by moving the pointer that can improve the current value. Same-direction (slow/fast) pointers handle "
            "in-place array deduplication or linked list cycle detection (Floyd's tortoise and hare)."
        ),
    },
    {
        "id": "rc-dsa-sliding-window",
        "title": "Sliding Window: Fixed and Variable Window Subarrays",
        "subject": "Data Structures and Algorithms",
        "topic": "Sliding Window",
        "doc_type": "concept_guide",
        "source": "DSA Pattern Reference",
        "rubric_concepts": [
            "contiguous subarray/substring requirement",
            "fixed-size vs variable-size window expansion and shrinking",
            "amortized O(n) time because each element enters and leaves once",
            "maintaining window state with counters or hash maps",
        ],
        "content": (
            "Sliding Window maintains a contiguous range [left, right] over an array or string. Instead of "
            "recomputing sums or frequencies from scratch (O(n*k) or O(n^2)), it adds the entering element at `right` "
            "and removes the exiting element at `left`. Variable-size windows expand `right` and shrink `left` while "
            "a constraint is violated or satisfied, achieving O(n) amortized time."
        ),
    },
    {
        "id": "rc-dsa-linked-lists",
        "title": "Linked Lists: Nodes, Pointers, and Array Trade-offs",
        "subject": "Data Structures and Algorithms",
        "topic": "Linked Lists",
        "doc_type": "concept_guide",
        "source": "CLRS / Standard DSA Reference",
        "rubric_concepts": [
            "non-contiguous nodes storing value + next/prev pointers",
            "O(1) insertion/deletion given a node reference vs O(n) search/access",
            "singly vs doubly linked list memory overhead",
            "dummy head node and null-pointer edge cases",
        ],
        "content": (
            "A Linked List consists of nodes connected via pointers rather than contiguous memory. Accessing the k-th "
            "element requires O(n) traversal, unlike O(1) in arrays. However, inserting or deleting a node at a known "
            "pointer is O(1) without shifting elements. Key edge cases: empty list, single node, head/tail updates, "
            "and avoiding memory leaks or lost references when reversing."
        ),
    },
    {
        "id": "rc-dsa-stacks-queues",
        "title": "Stacks (LIFO) and Queues (FIFO): Mechanics and Applications",
        "subject": "Data Structures and Algorithms",
        "topic": "Stacks",
        "doc_type": "concept_guide",
        "source": "CLRS / Standard DSA Reference",
        "rubric_concepts": [
            "LIFO ordering (push, pop, peek in O(1))",
            "call stack, undo/redo, balanced parentheses, monotonic stack",
            "FIFO ordering in queues (enqueue, dequeue in O(1) with circular buffer or linked list)",
            "underflow/overflow edge cases",
        ],
        "content": (
            "A Stack follows Last-In, First-Out (LIFO) with O(1) push, pop, and peek. Used for function call stacks, "
            "expression evaluation, bracket matching, and DFS. A Queue follows First-In, First-Out (FIFO) with O(1) "
            "enqueue and dequeue (using a linked list or circular buffer; naive array shift(0) is O(n)). Used in BFS "
            "and task scheduling."
        ),
    },
    {
        "id": "rc-dsa-queues",
        "title": "Queues: FIFO Semantics, Circular Buffers, and BFS",
        "subject": "Data Structures and Algorithms",
        "topic": "Queues",
        "doc_type": "concept_guide",
        "source": "CLRS / Standard DSA Reference",
        "rubric_concepts": [
            "FIFO ordering (enqueue at rear, dequeue from front)",
            "why naive array shift is O(n) vs circular array / deque O(1)",
            "BFS level-order traversal and producer-consumer buffers",
        ],
        "content": (
            "A Queue enforces First-In, First-Out (FIFO) order. Enqueue adds to the back; dequeue removes from the front. "
            "Using a dynamic array's front-removal (`shift()`) takes O(n) due to element shifting, so production queues "
            "use doubly-linked lists, two-stack queues, or circular ring buffers for O(1) operations."
        ),
    },
    {
        "id": "rc-dsa-trees-bst",
        "title": "Trees & Binary Search Trees: Traversals and Invariants",
        "subject": "Data Structures and Algorithms",
        "topic": "Trees",
        "doc_type": "concept_guide",
        "source": "CLRS Trees Reference",
        "rubric_concepts": [
            "hierarchical nodes (root, parent, child, leaf, height/depth)",
            "DFS traversals (inorder, preorder, postorder) vs BFS level-order",
            "BST invariant: left subtree < node < right subtree",
            "balanced O(log n) vs skewed O(n) worst-case height",
        ],
        "content": (
            "A Tree is a connected acyclic graph with a root node. Binary trees have at most two children per node. "
            "DFS traversals (preorder, inorder, postorder) use recursion/stack; BFS uses a queue. In a Binary Search "
            "Tree (BST), every node in the left subtree is smaller and every node in the right subtree is larger. "
            "Inorder traversal of a BST yields sorted order. Search/insert are O(h), which is O(log n) when balanced "
            "but O(n) if skewed."
        ),
    },
    {
        "id": "rc-dsa-graphs",
        "title": "Graphs: Representations, BFS, DFS, and Cycle Detection",
        "subject": "Data Structures and Algorithms",
        "topic": "Graphs",
        "doc_type": "concept_guide",
        "source": "CLRS Graph Algorithms",
        "rubric_concepts": [
            "vertices and edges (directed/undirected, weighted/unweighted)",
            "adjacency list O(V+E) space vs adjacency matrix O(V^2) space",
            "BFS (shortest path in unweighted graphs) vs DFS (connectivity, topological sort)",
            "visited set to prevent infinite loops in cyclic graphs",
        ],
        "content": (
            "Graphs model pairwise relationships using vertices V and edges E. Adjacency lists use O(V + E) space and "
            "are ideal for sparse graphs; adjacency matrices use O(V^2) space for O(1) edge lookup. BFS explores "
            "layer-by-layer using a queue (shortest path in unweighted graphs); DFS explores depth-first using recursion "
            "or a stack. Always track a `visited` set to avoid infinite loops on cycles."
        ),
    },
    {
        "id": "rc-dsa-dp",
        "title": "Dynamic Programming: Overlapping Subproblems & Optimal Substructure",
        "subject": "Data Structures and Algorithms",
        "topic": "Dynamic Programming",
        "doc_type": "concept_guide",
        "source": "CLRS Dynamic Programming",
        "rubric_concepts": [
            "optimal substructure and overlapping subproblems",
            "top-down memoization vs bottom-up tabulation",
            "state definition and recurrence transition",
            "base cases and space optimization",
        ],
        "content": (
            "Dynamic Programming solves problems with overlapping subproblems and optimal substructure by storing "
            "subproblem results instead of recomputing them (turning exponential recursion into polynomial time). "
            "Top-down uses recursion + memoization cache; bottom-up fills a DP table iteratively from base cases. "
            "Defining the DP state and transition recurrence clearly is the core step."
        ),
    },
    {
        "id": "rc-dsa-recursion",
        "title": "Recursion: Base Case, Recursive Step, and Call Stack",
        "subject": "Data Structures and Algorithms",
        "topic": "Recursion",
        "doc_type": "concept_guide",
        "source": "Standard CS Reference",
        "rubric_concepts": [
            "base case to terminate recursion",
            "recursive case reducing toward the base case",
            "call stack frames and O(depth) space complexity",
            "stack overflow risk when base case is missing or unreachable",
        ],
        "content": (
            "Recursion solves a problem by breaking it into smaller instances of itself. Every recursive function "
            "needs a base case (stopping condition) and a recursive step that strictly progresses toward the base case. "
            "Each call pushes a frame onto the call stack, consuming O(depth) memory; missing base cases cause stack overflow."
        ),
    },
    {
        "id": "rc-dsa-hashing",
        "title": "Hashing: Hash Functions, Collisions, and O(1) Average Lookup",
        "subject": "Data Structures and Algorithms",
        "topic": "Hashing",
        "doc_type": "concept_guide",
        "source": "CLRS Hash Tables",
        "rubric_concepts": [
            "hash function mapping keys to bucket indices",
            "collisions and resolution (chaining vs open addressing)",
            "O(1) average lookup/insert vs O(n) worst-case on heavy collisions",
            "load factor and rehashing",
        ],
        "content": (
            "Hash tables map keys to array buckets using a deterministic hash function. Because different keys can "
            "hash to the same bucket (collisions), implementations use separate chaining (linked lists/buckets) or "
            "open addressing (probing). With a good hash function and low load factor (rehashing when needed), lookup, "
            "insert, and delete are O(1) average time, though worst-case is O(n)."
        ),
    },
    # --- Backend Development ---
    {
        "id": "rc-backend-nodejs",
        "title": "Node.js Runtime: Single-Threaded Event Loop & Non-Blocking I/O",
        "subject": "Backend Development",
        "topic": "Node.js",
        "doc_type": "framework_doc",
        "source": "Node.js Official Docs",
        "rubric_concepts": [
            "V8 JS engine + libuv event loop",
            "single-threaded JS execution vs async non-blocking I/O",
            "blocking the event loop with CPU-heavy synchronous code",
            "callbacks, Promises, and microtask vs macrotask queues",
        ],
        "content": (
            "Node.js executes JavaScript on a single main thread using V8, while delegating I/O operations (files, "
            "network, timers) to the OS kernel or libuv thread pool. When I/O completes, callbacks/promises are queued "
            "for the event loop. This lets Node handle thousands of concurrent I/O-bound requests without spawning a "
            "thread per request, though CPU-heavy synchronous work blocks all requests."
        ),
    },
    {
        "id": "rc-backend-express",
        "title": "Express.js Architecture: App, Routing, Middleware, and Responses",
        "subject": "Backend Development",
        "topic": "Express.js",
        "doc_type": "framework_doc",
        "source": "Express.js Official Docs",
        "rubric_concepts": [
            "request-response pipeline",
            "route handlers (`req`, `res`, `next`)",
            "middleware ordering and `express.json()`",
            "sending responses (`res.json`, `res.status`) and early returns",
        ],
        "content": (
            "Express.js is a minimal Node.js web framework built around a middleware pipeline. Requests flow through "
            "registered middleware (`app.use(...)`) and route handlers (`app.get`, `app.post`) in declaration order. "
            "Handlers read `req.params`, `req.query`, and `req.body` (parsed by `express.json()`), and send responses "
            "with `res.status(...).json(...)`."
        ),
    },
    {
        "id": "rc-backend-http-lifecycle",
        "title": "HTTP Request-Response Lifecycle",
        "subject": "Backend Development",
        "topic": "HTTP lifecycle",
        "doc_type": "concept_guide",
        "source": "MDN HTTP Reference",
        "rubric_concepts": [
            "DNS/TCP/TLS connection setup",
            "HTTP request components (method, URL/path, headers, body)",
            "server routing, middleware, controller, and database interaction",
            "HTTP response status codes, headers, and body",
        ],
        "content": (
            "An HTTP transaction starts when a client opens a TCP (and TLS for HTTPS) connection and sends a request "
            "containing a method (GET, POST, PUT, DELETE), path, headers, and optional body. The server parses the "
            "request, runs middleware and route controllers, interacts with data stores, and returns a status code "
            "(2xx success, 4xx client error, 5xx server error), response headers, and body."
        ),
    },
    {
        "id": "rc-backend-rest-api",
        "title": "REST APIs & API Design: Resources, Methods, and Status Codes",
        "subject": "Backend Development",
        "topic": "REST APIs",
        "doc_type": "concept_guide",
        "source": "REST / HTTP Standards",
        "rubric_concepts": [
            "stateless client-server architecture",
            "resource-oriented noun URLs (`/users`, `/orders/{id}`)",
            "HTTP methods (GET safe/idempotent, POST, PUT, PATCH, DELETE)",
            "meaningful status codes (200, 201, 204, 400, 401, 403, 404, 409, 500)",
        ],
        "content": (
            "REST APIs model entities as resources at noun-based URLs and manipulate them with standard HTTP methods: "
            "GET (read), POST (create, 201), PUT/PATCH (update), DELETE (remove, 200/204). Requests are stateless—each "
            "carries all auth and context needed. Proper status codes communicate outcomes clearly to clients."
        ),
    },
    {
        "id": "rc-backend-middleware",
        "title": "Middleware Pipeline: Execution Order, `next()`, and Error Handling",
        "subject": "Backend Development",
        "topic": "Middleware",
        "doc_type": "framework_doc",
        "source": "Express.js Middleware Guide",
        "rubric_concepts": [
            "functions with `(req, res, next)` running between request and response",
            "calling `next()` to pass control vs forgetting `next()` (hanging request)",
            "mutating `req` (e.g., `req.user`) for downstream controllers",
            "error-handling middleware `(err, req, res, next)` with 4 parameters",
        ],
        "content": (
            "Middleware functions intercept requests before route controllers. They can inspect or modify `req`/`res` "
            "(e.g., attaching `req.user` after JWT verification), short-circuit with a response (e.g., 401 Unauthorized), "
            "or call `next()` to pass control to the next handler. Forgetting both `res.send()` and `next()` leaves the "
            "client hanging. Calling `next(err)` jumps to 4-arg error middleware `(err, req, res, next)`."
        ),
    },
    {
        "id": "rc-backend-controllers-routing",
        "title": "Routing & Controllers: Separation of Concerns",
        "subject": "Backend Development",
        "topic": "Controllers",
        "doc_type": "concept_guide",
        "source": "Backend Architecture Guide",
        "rubric_concepts": [
            "routes map HTTP method + path to controller functions",
            "controllers handle request parsing, validation, and response formatting",
            "services/repositories encapsulate business logic and DB queries",
            "maintainability, testability, and avoiding bloated route files",
        ],
        "content": (
            "Separating routes, controllers, and services keeps backend code modular. Routes define URL endpoints and "
            "attach middleware; controllers extract `req.params`/`req.body`, invoke service logic, and return HTTP "
            "responses; services hold reusable business rules independent of HTTP."
        ),
    },
    {
        "id": "rc-backend-auth",
        "title": "Authentication vs Authorization: Identity, JWT, and RBAC",
        "subject": "Backend Development",
        "topic": "Authentication",
        "doc_type": "concept_guide",
        "source": "OWASP / Web Security Reference",
        "rubric_concepts": [
            "Authentication = verifying who the user is (401 Unauthorized)",
            "Authorization = verifying what the user is allowed to do (403 Forbidden)",
            "password hashing (bcrypt/argon2) vs plain text",
            "stateless JWT tokens vs server-side sessions",
        ],
        "content": (
            "Authentication proves identity (login with hashed password, issuing a session or signed JWT; missing/invalid "
            "credentials return 401). Authorization checks permissions, roles, or resource ownership after authentication "
            "(insufficient permissions return 403). Never store plain-text passwords; always hash with salt (e.g., bcrypt)."
        ),
    },
    {
        "id": "rc-backend-async-error",
        "title": "Async/Await & Error Handling in Backend Services",
        "subject": "Backend Development",
        "topic": "Async/Await",
        "doc_type": "concept_guide",
        "source": "MDN / Node.js / FastAPI Docs",
        "rubric_concepts": [
            "Promises and `async`/`await` syntactic sugar",
            "forgetting `await` returns a Promise/coroutine instead of resolved data",
            "`try/catch` around awaited calls and forwarding errors to centralized error handler",
            "parallel execution with `Promise.all` vs sequential `await`",
        ],
        "content": (
            "`async`/`await` lets asynchronous Promise-based code read sequentially without blocking the event loop. "
            "Omitting `await` yields a pending Promise (often serializing to `{}` in JSON). Wrap `await` calls in "
            "`try/catch` (or async error wrappers) so rejections reach the error handler instead of crashing or hanging."
        ),
    },
    # --- Database Development ---
    {
        "id": "rc-db-mongo-fundamentals",
        "title": "MongoDB Fundamentals: Documents, Collections, and BSON",
        "subject": "Database Development",
        "topic": "MongoDB Fundamentals",
        "doc_type": "mongodb_pattern",
        "source": "MongoDB Official Manual",
        "rubric_concepts": [
            "document-oriented NoSQL model (JSON-like BSON documents)",
            "database -> collection -> document hierarchy",
            "flexible schema vs schema validation ($jsonSchema / Mongoose / Pydantic)",
            "automatic `_id` ObjectId primary key",
        ],
        "content": (
            "MongoDB stores data as BSON (Binary JSON) documents inside collections, rather than rows in rigid tables. "
            "Every document has a unique `_id` field. While collections are schema-flexible (documents can have different "
            "fields), production apps enforce validation (e.g., Mongoose or MongoDB `$jsonSchema`) to prevent corrupt data."
        ),
    },
    {
        "id": "rc-db-mongo-crud-filtering",
        "title": "MongoDB CRUD, Filtering Operators, and Projections",
        "subject": "Database Development",
        "topic": "CRUD",
        "doc_type": "mongodb_pattern",
        "source": "MongoDB Official Manual",
        "rubric_concepts": [
            "insertOne/insertMany, find/findOne, updateOne ($set, $inc), deleteOne",
            "comparison & logical operators ($gt, $gte, $in, $or, $and)",
            "projections to limit returned fields",
            "cursor pagination (sort, skip, limit)",
        ],
        "content": (
            "MongoDB CRUD uses `insertOne`/`insertMany`, `find`/`findOne`, `updateOne`/`updateMany` with update "
            "operators (`$set`, `$inc`, `$push`), and `deleteOne`/`deleteMany`. Queries filter using operators like "
            "`$gt`, `$gte`, `$in`, `$ne`, and `$or`. Projections (`{ name: 1, _id: 0 }`) reduce network payload."
        ),
    },
    {
        "id": "rc-db-mongo-aggregation",
        "title": "MongoDB Aggregation Pipelines: Stages and Server-Side Processing",
        "subject": "Database Development",
        "topic": "Aggregation Pipelines",
        "doc_type": "mongodb_pattern",
        "source": "MongoDB Aggregation Docs",
        "rubric_concepts": [
            "multi-stage data processing pipeline ($match, $group, $project, $sort, $lookup)",
            "filtering early with $match to leverage indexes and shrink pipeline data",
            "why aggregating in DB beats fetching all docs into app memory",
        ],
        "content": (
            "An Aggregation Pipeline transforms documents through sequential stages: `$match` filters, `$group` "
            "aggregates (`$sum`, `$avg`, `$count`), `$sort` orders, `$project` reshapes, and `$lookup` joins. "
            "Running aggregations in MongoDB avoids transferring huge datasets over the network into Node/Python memory. "
            "Place `$match` and `$sort` early so they can use indexes."
        ),
    },
    {
        "id": "rc-db-mongo-indexing",
        "title": "MongoDB Indexing: B-Trees, Read Speed, and Write Trade-offs",
        "subject": "Database Development",
        "topic": "Indexing",
        "doc_type": "mongodb_pattern",
        "source": "MongoDB Indexing & Performance Docs",
        "rubric_concepts": [
            "COLLSCAN (full collection scan) vs IXSCAN (index scan)",
            "B-tree index structure enabling fast lookups and range/sort queries",
            "write overhead (inserts/updates/deletes must update indexes) and RAM usage",
            "compound indexes and the ESR (Equality, Sort, Range) rule",
        ],
        "content": (
            "Without an index, MongoDB performs a `COLLSCAN`, reading every document in the collection. A B-tree "
            "index stores sorted field values with pointers to documents, enabling `IXSCAN` in O(log n) time. "
            "However, every index consumes RAM/disk and slows down writes (`insert`, `update`, `delete`) because "
            "each index must be updated. Use `explain('executionStats')` to verify index usage."
        ),
    },
    {
        "id": "rc-db-mongo-schema-relationships",
        "title": "MongoDB Schema Design, Relationships, and Transactions",
        "subject": "Database Development",
        "topic": "Schema Design",
        "doc_type": "mongodb_pattern",
        "source": "MongoDB Data Modeling Docs",
        "rubric_concepts": [
            "embedding (denormalized, single-query atomic reads) vs referencing (normalized, `$lookup`)",
            "16MB document size limit and unbounded array anti-pattern",
            "multi-document ACID transactions vs single-document atomicity",
        ],
        "content": (
            "In MongoDB, data that is accessed together is often embedded in one document for fast single-read "
            "performance and single-document atomicity. Use referencing (storing `_id`s) for many-to-many relations "
            "or unbounded arrays that could exceed the 16MB document limit. Multi-document ACID transactions ensure "
            "all-or-nothing updates across multiple documents/collections when needed."
        ),
    },
    # --- Frontend Development ---
    {
        "id": "rc-fe-html-css",
        "title": "HTML Semantics & CSS Layout/Specificity",
        "subject": "Frontend Development",
        "topic": "HTML",
        "doc_type": "concept_guide",
        "source": "MDN Web Docs",
        "rubric_concepts": [
            "semantic HTML tags (`header`, `main`, `nav`, `button`) for accessibility & SEO",
            "CSS box model (content, padding, border, margin)",
            "specificity hierarchy (inline > id > class > element)",
            "Flexbox (1D) vs CSS Grid (2D)",
        ],
        "content": (
            "Semantic HTML elements describe meaning (`<nav>`, `<article>`, `<button>`) rather than just appearance, "
            "improving screen-reader accessibility and SEO. CSS controls layout via the Box Model, Flexbox (1-axis), "
            "and Grid (2-axis), resolving conflicting rules via specificity and cascade order."
        ),
    },
    {
        "id": "rc-fe-javascript",
        "title": "JavaScript Core: Types, Coercion, Closures, and Event Loop",
        "subject": "Frontend Development",
        "topic": "JavaScript",
        "doc_type": "concept_guide",
        "source": "MDN JavaScript Reference",
        "rubric_concepts": [
            "`===` strict equality vs `==` loose equality with type coercion",
            "closures (inner function retaining access to outer lexical scope)",
            "hoisting, `let`/`const` block scope vs `var` function scope",
            "browser event loop, call stack, and async callbacks/Promises",
        ],
        "content": (
            "JavaScript's `==` performs type coercion (`0 == false` is true, `'' == 0` is true), whereas `===` checks "
            "both value and type without coercion. Closures allow a function to remember variables from its outer lexical "
            "scope even after the outer function returns. Prefer `const`/`let` (block-scoped) over `var`."
        ),
    },
    {
        "id": "rc-fe-dom",
        "title": "The DOM: Tree Structure, Manipulation, and Event Delegation",
        "subject": "Frontend Development",
        "topic": "DOM",
        "doc_type": "concept_guide",
        "source": "MDN DOM Reference",
        "rubric_concepts": [
            "DOM as an in-memory tree representation of HTML",
            "selecting and updating nodes (`querySelector`, `textContent`, `addEventListener`)",
            "event bubbling and event delegation on parent containers",
            "reflow/repaint performance cost of excessive DOM mutations",
        ],
        "content": (
            "The Document Object Model (DOM) represents HTML as a tree of objects that JavaScript can query and mutate. "
            "Events bubble up from target elements to ancestors, enabling event delegation (attaching one listener to "
            "a parent instead of hundreds of children). Batching DOM updates avoids costly layout reflows."
        ),
    },
    {
        "id": "rc-fe-react-components-hooks",
        "title": "React: Components, State, Hooks, and Rendering Lifecycle",
        "subject": "Frontend Development",
        "topic": "React",
        "doc_type": "framework_doc",
        "source": "React Official Docs",
        "rubric_concepts": [
            "declarative UI as a function of props and state",
            "props (immutable inputs) vs state (mutable component memory)",
            "Virtual DOM diffing / reconciliation and why `key` props matter in lists",
            "Hooks rules (top-level only) and `useState` / `useEffect` dependency arrays",
        ],
        "content": (
            "React builds UIs from reusable components that receive read-only `props` and manage internal `state`. "
            "Updating state via `setState` triggers a re-render; React compares the new Virtual DOM tree with the "
            "previous one (reconciliation) and commits minimal real DOM updates. Hooks (`useState`, `useEffect`) must "
            "only be called at the top level of components, never inside conditions or loops."
        ),
    },
    {
        "id": "rc-fe-state-api-rendering",
        "title": "Frontend State Management, API Integration, and Rendering",
        "subject": "Frontend Development",
        "topic": "State Management",
        "doc_type": "framework_doc",
        "source": "React / Web Architecture Docs",
        "rubric_concepts": [
            "local state vs lifted state vs global context/store",
            "fetching data in `useEffect` with loading, error, and cleanup/abort states",
            "avoiding stale closures and infinite re-render loops",
            "client-side rendering vs server-side rendering",
        ],
        "content": (
            "Keep state as local as possible and lift it up only when sibling components need to share it; use Context "
            "or external stores for app-wide state. When integrating APIs, always track loading and error states, "
            "handle async race conditions/cleanup in `useEffect`, and include proper dependency arrays."
        ),
    },
]


async def seed_reverse_classroom_kb(db: Any) -> int:
    """Seed authoritative Reverse Classroom knowledge docs if not already present."""
    coll = db["reverse_classroom_kb"]
    inserted = 0
    for raw in REVERSE_CLASSROOM_KB_DOCS:
        existing = await coll.find_one({"id": raw["id"]})
        if existing:
            continue
        doc = {
            **raw,
            "topic_slug": normalize_topic_slug(raw["topic"]),
            "tokens": _tokenize(
                f"{raw['subject']} {raw['topic']} {raw['title']} "
                f"{' '.join(raw.get('rubric_concepts') or [])} {raw['content']}"
            ),
        }
        await coll.insert_one(doc)
        inserted += 1
    return inserted


def _subject_to_debug_technologies(subject: str) -> List[str]:
    s = (subject or "").lower()
    if "backend" in s:
        return ["node-express", "python-fastapi"]
    if "database" in s or "mongo" in s:
        return ["mongodb"]
    return []


async def retrieve_context(
    db: Any,
    *,
    subject: str,
    topic: str,
    query_text: str = "",
    top_k: int = 4,
) -> List[Dict[str, Any]]:
    """Retrieve top-k relevant knowledge chunks for the current subject, topic, and query."""
    count = await db["reverse_classroom_kb"].count_documents({})
    if count == 0:
        await seed_reverse_classroom_kb(db)

    rc_docs = await db["reverse_classroom_kb"].find({}).to_list(length=200)

    # Also pull relevant docs from existing debug_knowledge_base if applicable
    debug_techs = _subject_to_debug_technologies(subject)
    debug_docs: List[Dict[str, Any]] = []
    if debug_techs:
        debug_docs = await db["debug_knowledge_base"].find(
            {"technology": {"$in": debug_techs}}
        ).to_list(length=100)

    all_docs = rc_docs + debug_docs
    if not all_docs:
        return []

    topic_slug = normalize_topic_slug(topic)
    topic_lower = (topic or "").strip().lower()
    subject_lower = (subject or "").strip().lower()

    q_tokens = _tokenize(f"{subject} {topic} {query_text}")
    q_counts = Counter(q_tokens)

    n_docs = len(all_docs)
    df: Counter[str] = Counter()
    for d in all_docs:
        toks = set(d.get("tokens") or _tokenize(f"{d.get('title', '')} {d.get('content', '')}"))
        for t in toks:
            df[t] += 1

    scored: List[Dict[str, Any]] = []
    for d in all_docs:
        d_tokens = d.get("tokens") or _tokenize(f"{d.get('title', '')} {d.get('content', '')}")
        d_counts = Counter(d_tokens)
        doc_len = max(1, len(d_tokens))

        score = 0.0
        for tok, qf in q_counts.items():
            tf = d_counts.get(tok, 0)
            if tf > 0:
                idf = math.log(1.0 + (n_docs - df[tok] + 0.5) / (df[tok] + 0.5))
                bm25_tf = (tf * 2.2) / (tf + 1.2 * (0.25 + 0.75 * (doc_len / 120.0)))
                score += idf * bm25_tf * min(qf, 3)

        # Metadata boosts
        doc_subject = (d.get("subject") or "").lower()
        doc_topic = (d.get("topic") or "").lower()
        doc_topic_slug = d.get("topic_slug") or normalize_topic_slug(doc_topic)

        if doc_subject and doc_subject == subject_lower:
            score += 1.5
        if doc_topic and (doc_topic == topic_lower or doc_topic_slug == topic_slug):
            score += 4.0
        elif topic_lower and (topic_lower in doc_topic or topic_lower in (d.get("title") or "").lower()):
            score += 2.5

        if score > 0:
            scored.append(
                {
                    "id": d["id"],
                    "title": d["title"],
                    "doc_type": d.get("doc_type", "concept_guide"),
                    "source": d.get("source", "Codyssey Knowledge Base"),
                    "subject": d.get("subject", subject),
                    "topic": d.get("topic", topic),
                    "rubric_concepts": d.get("rubric_concepts", []),
                    "score": round(score, 3),
                    "content": d["content"],
                }
            )

    scored.sort(key=lambda x: x["score"], reverse=True)
    return scored[:top_k]


def format_rag_context(chunks: List[Dict[str, Any]], max_chars: int = 2200) -> str:
    """Format retrieved reference chunks separately from conversation history."""
    if not chunks:
        return "No specific reference chunks matched; rely on verified computer science fundamentals."
    lines: List[str] = []
    used = 0
    for idx, ch in enumerate(chunks, start=1):
        entry = f"[{idx}] ({ch['source']} | {ch['topic']}) {ch['title']}:\n{ch['content']}"
        if used + len(entry) > max_chars:
            remaining = max_chars - used
            if remaining > 120:
                lines.append(entry[:remaining] + "...")
            break
        lines.append(entry)
        used += len(entry) + 2
    return "\n\n".join(lines)


def collect_rubric_concepts(chunks: List[Dict[str, Any]], topic: str) -> List[str]:
    """Collect target rubric concepts from retrieved chunks for a topic."""
    concepts: List[str] = []
    seen = set()
    for ch in chunks:
        for c in ch.get("rubric_concepts") or []:
            if c not in seen:
                seen.add(c)
                concepts.append(c)
    if not concepts:
        concepts = [
            f"core definition and purpose of {topic}",
            f"how {topic} works step-by-step",
            f"practical example or code walkthrough of {topic}",
            f"edge cases, trade-offs, or complexity of {topic}",
        ]
    return concepts[:6]
