# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: chat.spec.js >> get_current_time — live Ollama tests >> "Can you tell me what time it is right now?"
- Location: tests\chat.spec.js:176:5

# Error details

```
Error: expect(locator).toBeEnabled() failed

Locator:  locator('#send-btn')
Expected: enabled
Received: disabled
Timeout:  75000ms

Call log:
  - Expect "toBeEnabled" with timeout 75000ms
  - waiting for locator('#send-btn')
    77 × locator resolved to <button disabled title="Send" id="send-btn">…</button>
       - unexpected value "disabled"

```

# Page snapshot

```yaml
- generic [ref=e2]:
  - generic [ref=e3]:
    - heading "ChatOnel" [level=1] [ref=e4]
    - generic [ref=e5]: Model
    - combobox "Select model" [ref=e6] [cursor=pointer]:
      - option "gemma4"
      - option "qwen3.5" [selected]
  - generic [ref=e7]:
    - textbox "Type a message…" [disabled] [ref=e8]
    - button "Send" [disabled] [ref=e9]:
      - img [ref=e10]
  - generic [ref=e13]:
    - generic [ref=e14]:
      - generic [ref=e15]: You
      - generic [ref=e16]: Can you tell me what time it is right now?
    - generic [ref=e18]: Thinking…
    - generic [ref=e21]:
      - generic [ref=e22]: Assistant
      - generic [ref=e23]: ▋
```

# Test source

```ts
  90  |   await mockOllama(page, 'Sure, I can help!');
  91  | 
  92  |   await page.locator('#user-input').fill('Can you help?');
  93  |   await page.locator('#send-btn').click();
  94  | 
  95  |   await expect(page.locator('.msg.assistant .label')).toHaveText('Assistant');
  96  |   await expect(page.locator('.msg.assistant .bubble')).toContainText('Sure, I can help!');
  97  | });
  98  | 
  99  | // ── Scenario 7: Input cleared after send ─────────────────────────────────────
  100 | 
  101 | test('input is cleared and re-enabled after the response', async ({ page }) => {
  102 |   await page.goto('/');
  103 |   await mockOllama(page, 'Done.');
  104 | 
  105 |   await page.locator('#user-input').fill('ping');
  106 |   await page.locator('#send-btn').click();
  107 | 
  108 |   await expect(page.locator('.msg.assistant .bubble')).toBeVisible();
  109 |   await expect(page.locator('#user-input')).toHaveValue('');
  110 |   await expect(page.locator('#send-btn')).toBeEnabled();
  111 | });
  112 | 
  113 | // ── Scenario 8: API connection error ─────────────────────────────────────────
  114 | 
  115 | test('shows an error bubble when the API is unreachable', async ({ page }) => {
  116 |   await page.goto('/');
  117 |   await page.route('http://localhost:11434/api/chat', route => route.abort());
  118 | 
  119 |   await page.locator('#user-input').fill('hello');
  120 |   await page.locator('#send-btn').click();
  121 | 
  122 |   await expect(page.locator('.msg.error .bubble')).toBeVisible();
  123 |   await expect(page.locator('.msg.error .bubble')).toContainText('Error:');
  124 | });
  125 | 
  126 | // ── Scenario 9: API returns HTTP error ───────────────────────────────────────
  127 | 
  128 | test('shows an error bubble when the API returns a server error', async ({ page }) => {
  129 |   await page.goto('/');
  130 |   await page.route('http://localhost:11434/api/chat', route =>
  131 |     route.fulfill({ status: 500, body: 'model not found' })
  132 |   );
  133 | 
  134 |   await page.locator('#user-input').fill('hello');
  135 |   await page.locator('#send-btn').click();
  136 | 
  137 |   await expect(page.locator('.msg.error .bubble')).toBeVisible();
  138 |   await expect(page.locator('.msg.error .bubble')).toContainText('Ollama error 500');
  139 | });
  140 | 
  141 | // ── Scenario 10: Multi-turn conversation ─────────────────────────────────────
  142 | 
  143 | test('multiple messages accumulate in the chat history', async ({ page }) => {
  144 |   await page.goto('/');
  145 | 
  146 |   await mockOllama(page, 'Reply one.');
  147 |   await page.locator('#user-input').fill('First message');
  148 |   await page.locator('#send-btn').click();
  149 |   await expect(page.locator('.msg.assistant .bubble').first()).toContainText('Reply one.');
  150 | 
  151 |   await mockOllama(page, 'Reply two.');
  152 |   await page.locator('#user-input').fill('Second message');
  153 |   await page.locator('#send-btn').click();
  154 | 
  155 |   await expect(page.locator('.msg.user .bubble')).toHaveCount(2);
  156 |   await expect(page.locator('.msg.assistant .bubble')).toHaveCount(2);
  157 | });
  158 | 
  159 | // ── Live tool-call tests (requires Ollama + qwen3.5) ─────────────────────────
  160 | // These tests hit the real Ollama API with no mocking.
  161 | // qwen3.5 supports tool calling so it will invoke get_current_time and
  162 | // return the actual date/time from the browser.
  163 | 
  164 | test.describe('get_current_time — live Ollama tests', () => {
  165 |   test.setTimeout(180_000);
  166 | 
  167 |   const TIME_PROMPTS = [
  168 |     'What time is it?',
  169 |     'What is the current time?',
  170 |     'Can you tell me what time it is right now?',
  171 |     "What's today's date and time?",
  172 |     'Give me the current date and time.',
  173 |   ];
  174 | 
  175 |   for (const prompt of TIME_PROMPTS) {
  176 |     test(`"${prompt}"`, async ({ page }) => {
  177 |       const consoleLogs = [];
  178 |       page.on('console', msg => consoleLogs.push(`[${msg.type()}] ${msg.text()}`));
  179 | 
  180 |       await page.goto('/');
  181 | 
  182 |       // Switch to qwen3.5 which supports tool calling
  183 |       await page.locator('#model-select').selectOption('qwen3.5');
  184 | 
  185 |       await page.locator('#user-input').fill(prompt);
  186 |       await page.locator('#send-btn').click();
  187 | 
  188 |       // Wait until streaming finishes — the app's 60s AbortController guarantees
  189 |       // the button re-enables even if Ollama is unreachable
> 190 |       await expect(page.locator('#send-btn')).toBeEnabled({ timeout: 75_000 });
      |                                               ^ Error: expect(locator).toBeEnabled() failed
  191 | 
  192 |       // If an error bubble appeared, fail with its text so the CI log is clear
  193 |       const errorBubble = page.locator('.msg.error .bubble');
  194 |       if (await errorBubble.isVisible()) {
  195 |         const errorText = await errorBubble.textContent();
  196 |         throw new Error(`Ollama returned an error: ${errorText}\nConsole: ${consoleLogs.join(' | ')}`);
  197 |       }
  198 | 
  199 |       const reply = await page.locator('.msg.assistant .bubble').last().textContent();
  200 | 
  201 |       // The tool returns new Date().toLocaleString() — response must be
  202 |       // non-empty and contain at least one digit (every date/time has numbers)
  203 |       expect(reply.trim().length, `Empty reply. Console: ${consoleLogs.join(' | ')}`).toBeGreaterThan(0);
  204 |       expect(reply, `No digit in reply: "${reply}"`).toMatch(/\d/);
  205 |     });
  206 |   }
  207 | });
  208 | 
```