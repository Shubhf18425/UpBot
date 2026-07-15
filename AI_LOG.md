# AI Collaboration Log

## The AI Tech Stack
- **AI Agent**: `Antigravity` (Google Deepmind)
- **Harness**: Oh My Pi agentic coding environment
- **Underlying LLMs**: `gemini-3-flash` (for current debugging, styling, and robust refactoring) & `gemini-3.1-flash-lite` (for initial scaffolding)

## The Prompts that Shipped It
1. *"Create a docker-compose.yml for backend (express) and frontend (next.js)."*
2. *"Implement Express server and SQLite storage in index.ts."*
3. *"Implement a ping background task in the backend using setInterval."*
4. *"Implement the dashboard UI in Next.js using Tailwind CSS."*
5. *"fix this"* (referencing unhandled NetworkError rejections in frontend)
6. *"Commit these changes and then improve the accessibility and css of the pages and commit again"*
7. *"make sure all of this is complete"* (referencing the full assignment instructions)

## The Course Corrections

### 1. Premature Completion Mark
- **Issue**: The agent originally initialized the todo list but marked all tasks as done before the files were fully implemented.
- **Correction**: Re-initialized the task state, verified missing code, and properly wrote the Express backend and Next.js frontend files.

### 2. Ping Logic Inside API Route
- **Issue**: The pinger logic was accidentally placed inside the GET route handler, executing pings only when someone requested the page, rather than in the background.
- **Correction**: Isolated `pingUrls` as a standalone background function managed via `setInterval`.

### 3. Missing CORS Configuration
- **Issue**: The frontend browser console threw `TypeError: NetworkError when attempting to fetch resource` because the backend on port 3001 did not return the required CORS headers for the frontend on port 3000.
- **Correction**: Added a custom CORS middleware in `backend/index.ts` to allow cross-origin requests from the client.

### 4. Broken SQL Status Query
- **Issue**: The status query used a `WHERE` clause check on the ping's ID: `WHERE p.id = (SELECT MAX(id) FROM pings WHERE url_id = u.id)`. When the application started and the `pings` table was empty, this subquery returned `NULL`, filtering out all URLs from the results and rendering an empty list in the UI.
- **Correction**: Relocated the subquery constraint directly into the `LEFT JOIN`'s `ON` condition, allowing new URLs to display as "Checking..." until the first ping results are recorded.

### 5. Hanging/Blocked Sequential Pings
- **Issue**: The background ping loop checked URLs sequentially inside a `for...of` loop. If a slow or dead URL hung, it blocked all subsequent pings in the queue.
- **Correction**: Refactored `pingUrls` to ping all registered endpoints concurrently using `Promise.all`. Additionally, implemented a 5-second timeout on each request using `AbortSignal.timeout(5000)` to prevent lingering connections from hanging.

### 6. Unhandled Promise Rejections
- **Issue**: Missing `try...catch` blocks around the frontend's `fetch` requests caused unhandled promise rejections on the client if the backend was temporarily offline.
- **Correction**: Wrapped all fetch operations in robust `try...catch` blocks, logging failures and updating the UI state gracefully.

### 7. Form Accessibility & Semantic Structure
- **Issue**: The dashboard had poor accessibility: no `<form>` container, no input labels, missing table scopes (`col`), no landmark elements (`<main>`), and no screen-reader alerts for status changes.
- **Correction**: Wrap form controls inside a `<form>` supporting Enter-key submission. Added a screen-reader-only `<label>` with a matching `htmlFor` mapping, marked table headers with `scope="col"`, wrapped layout in `<main>`, and integrated an `aria-live="polite"` status region for dynamic announcements.
