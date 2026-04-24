const { test, expect } = require('@playwright/test');

// A minimal NDJSON response that mimics Ollama's streaming format
function ollamaResponse(text) {
  return `{"message":{"content":"${text}"}}\n{"done":true,"message":{"content":""}}\n`;
}

// Mock the Ollama API before each test that needs a response
function mockOllama(page, text) {
  return page.route('http://localhost:11434/api/chat', route =>
    route.fulfill({
      status: 200,
      contentType: 'application/x-ndjson',
      body: ollamaResponse(text),
    })
  );
}

// ── Scenario 1: Page loads correctly ─────────────────────────────────────────

test('page renders with correct title and elements', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('ChatOnel');
  await expect(page.locator('#header h1')).toHaveText('ChatOnel');
  await expect(page.locator('#user-input')).toBeVisible();
  await expect(page.locator('#send-btn')).toBeVisible();
  await expect(page.locator('#messages')).toBeEmpty();
});

test('send button is enabled and input is focused on load', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#send-btn')).toBeEnabled();
  await expect(page.locator('#user-input')).toBeFocused();
});

// ── Scenario 2: Empty input ───────────────────────────────────────────────────

test('sending an empty message does nothing', async ({ page }) => {
  await page.goto('/');
  await page.locator('#send-btn').click();
  await expect(page.locator('#messages .msg')).toHaveCount(0);
});

// ── Scenario 3: User sends a message ─────────────────────────────────────────

test('user message appears in the chat after clicking send', async ({ page }) => {
  await page.goto('/');
  await mockOllama(page, 'Hello back!');

  await page.locator('#user-input').fill('Hello');
  await page.locator('#send-btn').click();

  await expect(page.locator('.msg.user .label')).toHaveText('You');
  await expect(page.locator('.msg.user .bubble')).toHaveText('Hello');
});

// ── Scenario 4: Enter key sends ───────────────────────────────────────────────

test('pressing Enter sends the message', async ({ page }) => {
  await page.goto('/');
  await mockOllama(page, 'Got it!');

  await page.locator('#user-input').fill('Test via Enter');
  await page.locator('#user-input').press('Enter');

  await expect(page.locator('.msg.user .bubble')).toHaveText('Test via Enter');
});

// ── Scenario 5: Shift+Enter adds a newline ────────────────────────────────────

test('Shift+Enter adds a newline without sending', async ({ page }) => {
  await page.goto('/');

  await page.locator('#user-input').fill('line one');
  await page.locator('#user-input').press('Shift+Enter');
  await page.locator('#user-input').pressSequentially('line two');

  // No messages sent
  await expect(page.locator('#messages .msg')).toHaveCount(0);

  // Textarea value contains a newline
  const value = await page.locator('#user-input').inputValue();
  expect(value).toContain('\n');
});

// ── Scenario 6: Assistant reply appears ──────────────────────────────────────

test('assistant reply appears after a successful API response', async ({ page }) => {
  await page.goto('/');
  await mockOllama(page, 'Sure, I can help!');

  await page.locator('#user-input').fill('Can you help?');
  await page.locator('#send-btn').click();

  await expect(page.locator('.msg.assistant .label')).toHaveText('Assistant');
  await expect(page.locator('.msg.assistant .bubble')).toContainText('Sure, I can help!');
});

// ── Scenario 7: Input cleared after send ─────────────────────────────────────

test('input is cleared and re-enabled after the response', async ({ page }) => {
  await page.goto('/');
  await mockOllama(page, 'Done.');

  await page.locator('#user-input').fill('ping');
  await page.locator('#send-btn').click();

  await expect(page.locator('.msg.assistant .bubble')).toBeVisible();
  await expect(page.locator('#user-input')).toHaveValue('');
  await expect(page.locator('#send-btn')).toBeEnabled();
});

// ── Scenario 8: API connection error ─────────────────────────────────────────

test('shows an error bubble when the API is unreachable', async ({ page }) => {
  await page.goto('/');
  await page.route('http://localhost:11434/api/chat', route => route.abort());

  await page.locator('#user-input').fill('hello');
  await page.locator('#send-btn').click();

  await expect(page.locator('.msg.error .bubble')).toBeVisible();
  await expect(page.locator('.msg.error .bubble')).toContainText('Error:');
});

// ── Scenario 9: API returns HTTP error ───────────────────────────────────────

test('shows an error bubble when the API returns a server error', async ({ page }) => {
  await page.goto('/');
  await page.route('http://localhost:11434/api/chat', route =>
    route.fulfill({ status: 500, body: 'model not found' })
  );

  await page.locator('#user-input').fill('hello');
  await page.locator('#send-btn').click();

  await expect(page.locator('.msg.error .bubble')).toBeVisible();
  await expect(page.locator('.msg.error .bubble')).toContainText('Ollama error 500');
});

// ── Scenario 10: Multi-turn conversation ─────────────────────────────────────

test('multiple messages accumulate in the chat history', async ({ page }) => {
  await page.goto('/');

  await mockOllama(page, 'Reply one.');
  await page.locator('#user-input').fill('First message');
  await page.locator('#send-btn').click();
  await expect(page.locator('.msg.assistant .bubble').first()).toContainText('Reply one.');

  await mockOllama(page, 'Reply two.');
  await page.locator('#user-input').fill('Second message');
  await page.locator('#send-btn').click();

  await expect(page.locator('.msg.user .bubble')).toHaveCount(2);
  await expect(page.locator('.msg.assistant .bubble')).toHaveCount(2);
});
