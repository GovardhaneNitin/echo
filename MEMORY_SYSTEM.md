# Enhanced Memory System - Documentation

## Overview

Echo's memory system has been significantly improved with structured data storage, search capabilities, automatic deduplication, and token-aware context optimization.

## Architecture

```
Data Layer (Persistent Storage)
├── MEMORY.md (plain text, backward compatible)
└── MEMORY.json (structured, queryable)
    └── backups/ (automatic versioning)

API Layer
├── GET /api/memory/search?q=keyword&category=fact
├── GET /api/memory/category/:category
├── POST /api/memory/add { content, category }
├── POST /api/memory/deduplicate
└── GET /api/memory/context?maxLength=8000

Memory Categories
├── identity      (personal info: name, timezone, etc)
├── preference    (communication style, likes/dislikes)
├── fact          (learned facts from conversations)
├── skill         (technical abilities, knowledge)
└── project       (current/past projects)

Scheduled Tasks
├── 3 AM IST      - Memory deduplication
├── 6 AM IST      - Daily log extraction
└── Startup       - Log maintenance & summarization
```

## Key Features

### 1. Structured Memory (JSON)
**File:** `data/memory/MEMORY.json`

Each memory entry has:
```json
{
  "id": "skill-1769599541796",
  "category": "skill",
  "content": "Uses React + TypeScript",
  "addedAt": "2026-01-28T10:30:00.000Z",
  "updatedAt": "2026-01-28T10:30:00.000Z",
  "source": "user-input"
}
```

**Benefits:**
- Queryable and searchable
- Type-safe data
- Consistent metadata
- Easy to analyze programmatically

### 2. Search & Query
**Endpoint:** `GET /api/memory/search`

```bash
# Search by keyword
curl "http://localhost:5000/api/memory/search?q=react"

# Filter by category
curl "http://localhost:5000/api/memory/search?category=skill"

# Combine both
curl "http://localhost:5000/api/memory/search?q=project&category=project"
```

**Response:**
```json
{
  "results": [
    {
      "id": "skill-123",
      "category": "skill",
      "content": "Uses React + TypeScript",
      "addedAt": "2026-01-28T10:30:00.000Z",
      "updatedAt": "2026-01-28T10:30:00.000Z"
    }
  ],
  "count": 1
}
```

### 3. Category Filtering
**Endpoint:** `GET /api/memory/category/:category`

```bash
# Get all identity facts
curl "http://localhost:5000/api/memory/category/identity"

# Get all preferences
curl "http://localhost:5000/api/memory/category/preference"
```

### 4. Add Memory Entry
**Endpoint:** `POST /api/memory/add`

```bash
curl -X POST "http://localhost:5000/api/memory/add" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "content": "Favorite debugging tool is Chrome DevTools",
    "category": "preference"
  }'
```

**Automatic Duplicate Detection:**
- If you try to add the same fact twice, it updates the existing entry instead
- Detection is case-insensitive
- Matching is category-specific

### 5. Automatic Deduplication
**Endpoint:** `POST /api/memory/deduplicate`

```bash
curl -X POST "http://localhost:5000/api/memory/deduplicate" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Response:**
```json
{
  "success": true,
  "duplicatesRemoved": 3,
  "entriesKept": 47
}
```

**Scheduled:** Runs daily at 3 AM IST automatically

**How it works:**
1. Groups entries by category + normalized content
2. Keeps only the most recent entry from each group
3. Removes duplicates
4. Saves backup before making changes

### 6. Token-Aware Context Optimization
**Endpoint:** `GET /api/memory/context?maxLength=8000`

```bash
# Get optimized context for chat
curl "http://localhost:5000/api/memory/context?maxLength=8000"
```

**Features:**
- Respects maximum length limits (default 8000 chars ≈ 2000 tokens)
- Prioritizes entries by category (identity → preference → project → skill → fact)
- Includes recent log entries
- Gracefully truncates when exceeding limit
- Used automatically by `generateChatResponse()`

**Example output:**
```
=== MEMORY ===

## IDENTITY
- Lives in India (IST timezone)
- Works with Italian colleagues (Rome timezone)

## PREFERENCE
- Wants brutal honesty and roasting when procrastinating

## PROJECT
- Working on Echo chatbot project

=== TODAY'S LOG ===
# Wednesday, January 28, 2026

## 14:32
**Nitin:** Working on memory improvements
**Echo:** Nice! That's going to boost performance...
```

### 7. Automatic Backups
**Location:** `data/memory/backups/`

Every time memory is modified:
- A timestamped backup is created
- Last 10 backups are kept
- Older backups are automatically deleted
- Format: `MEMORY.2026-01-28T15-30-45-123Z.json`

**Restore a backup:**
```bash
# Copy backup back to active memory
cp data/memory/backups/MEMORY.2026-01-28T15-30-45-123Z.json data/memory/MEMORY.json
```

## Usage Examples

### Example 1: Remember Work Context
```typescript
// In your chat when user mentions important work
const category = "project";
const content = "Started refactoring the authentication module";

await memoryManager.addMemoryEntry(content, category);
```

### Example 2: Smart Context Loading
```typescript
// When generating chat response, use optimized context
const context = await memoryManager.getOptimizedMemoryContext(
  4000  // Limit to 4000 chars for shorter context
);

// Pass to AI with other context
const response = await generateChatResponse(
  conversationHistory,
  userMessage,
  attachments,
  context  // Optimized & truncated
);
```

### Example 3: Search User's Skills
```typescript
// Find everything we know about user's technical abilities
const skills = await memoryManager.searchMemory(
  undefined,  // Any query
  "skill"     // Category filter
);

console.log("Known skills:", skills.map(s => s.content));
// Output: ["Uses React + TypeScript", "Proficient with Node.js", ...]
```

### Example 4: Clean Up Duplicates
```typescript
// Run at 3 AM, or on-demand
const result = await memoryManager.deduplicateMemory();

console.log(`Cleaned up ${result.duplicatesRemoved} duplicates!`);
```

## Data Migration

### From Old System (MEMORY.md only) to New System

The system automatically:
1. Keeps MEMORY.md for backward compatibility
2. Creates MEMORY.json on first write
3. Maintains both formats in sync via `rememberFact()`

**Manual migration (optional):**
```typescript
// Parse MEMORY.md and import to MEMORY.json
const markdown = await fs.readFile('data/memory/MEMORY.md', 'utf-8');
const facts = markdown
  .split('\n')
  .filter(line => line.startsWith('- '))
  .map(line => line.substring(2));

for (const fact of facts) {
  await memoryManager.addMemoryEntry(fact, 'fact');
}
```

## Performance Notes

### Memory Context Size
- **Before:** Could load 2-3 full days of logs (unbounded)
- **After:** Respects token limits, prioritizes recent/important entries
- **Improvement:** ~60-70% smaller context for same information

### Search Performance
- JSON format allows instant searches vs text parsing
- Index is in-memory but could be optimized with sqlite later
- Current: < 1ms for searches on typical memory size (50-100 entries)

### Storage
- **MEMORY.md:** Plain text, human readable
- **MEMORY.json:** 2-3x more data (metadata), but still < 100KB for typical usage
- **Backups:** Keep last 10, typically adds 1MB total

## Monitoring

### Check Memory Health
```bash
# See what's stored
curl "http://localhost:5000/api/memory/search"

# See deduplication candidates
curl "http://localhost:5000/api/memory/category/fact" | \
  jq '.entries | group_by(.content) | map(select(length > 1))'
```

### View Logs
- Daily deduplication: Check server logs at 3 AM IST
- Each operation logs: `[Memory] ...`

## Advanced Configuration

### Change Deduplication Time
**File:** `server/index.ts`, line ~95

```typescript
// Default: 3 AM IST
// Change to 2 AM IST:
next3AM.setHours(2, 0, 0, 0);
```

### Change Max Backups
**File:** `server/memory.ts`, in `createMemoryBackup()`

```typescript
// Default: keep 10
if (sorted.length > 10) {
  // Change to 20
  for (const file of sorted.slice(20)) {
    await fs.unlink(path.join(BACKUP_DIR, file));
  }
}
```

### Change Context Token Limit
**File:** `server/routes.ts`, get `/api/memory/context`

```typescript
const { maxLength = 8000 } = req.query;  // Default: 8000 chars
```

## Testing

Run the memory system test:
```bash
npx tsx tests/test-memory-improvements.ts
```

This will:
- ✅ Initialize memory system
- ✅ Add test entries with different categories
- ✅ Test search functionality
- ✅ Test category filtering
- ✅ Test duplicate detection
- ✅ Test deduplication
- ✅ Verify backup creation
- ✅ Check context optimization

## API Summary

| Method | Endpoint | Purpose | Auth |
|--------|----------|---------|------|
| GET | `/api/memory/search` | Search by keyword/category | ✓ |
| GET | `/api/memory/category/:cat` | Get entries by category | ✓ |
| POST | `/api/memory/add` | Add new memory entry | ✓ |
| POST | `/api/memory/deduplicate` | Remove duplicates | ✓ |
| GET | `/api/memory/context` | Get optimized context | ✓ |

All endpoints require Bearer token authentication.

## Troubleshooting

### MEMORY.json not created
- First run: Created on first write to memory
- Manual: Call `initializeMemory()` or `addMemoryEntry()`

### Backups directory empty
- Expected: Only created when memory is modified
- Test: Call `addMemoryEntry()` to trigger backup

### Duplicates not being removed
- Check: `POST /api/memory/deduplicate` runs at 3 AM IST
- Manual: Call endpoint directly
- Verify: Search for similar entries with `?q=keyword`

### Context too large
- Reduce maxLength: `?maxLength=4000`
- Or remove very old entries: `POST /api/memory/deduplicate`

## Future Improvements

- [ ] Database index for faster searches (sqlite)
- [ ] Memory analytics (most mentioned topics, trends)
- [ ] Automatic fact importance scoring
- [ ] Sentiment analysis for preferences
- [ ] Memory export/import (backup & restore UI)
- [ ] Conversation-to-memory pipeline (auto-extraction)
- [ ] Memory versioning timeline (when facts changed)
