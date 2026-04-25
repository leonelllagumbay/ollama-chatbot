#!/usr/bin/env python3
"""
Standalone test for the get_current_time Ollama tool call.

Usage:
    python tests/test_get_current_time.py
    python tests/test_get_current_time.py --model llama3.2   # override model
    python tests/test_get_current_time.py --url http://host:11434

Requires: pip install requests
"""

import argparse
import datetime
import json
import re
import sys

import requests

OLLAMA_URL = "http://localhost:11434/api/chat"
MODEL = "qwen3.5"

TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "get_current_time",
            "description": "Returns the current local date and time.",
            "parameters": {"type": "object", "properties": {}, "required": []},
        },
    }
]

MONTH_NAMES = [
    "", "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
]

PROMPTS = [
    "Hey, what time is it right now?",
    "Can you check the clock and tell me the current date and time?",
    "What's the exact time at this very moment?",
    "I need to know today's date and time — can you help?",
    "Quick question: what time does your clock show right now?",
]


# ── Tool execution (mirrors index.html executeTool) ───────────────────────────

def execute_tool(name: str) -> str | None:
    if name == "get_current_time":
        return datetime.datetime.now().strftime("%B %d, %Y %I:%M:%S %p")
    return None


# ── Ollama chat (non-streaming) ───────────────────────────────────────────────

def chat(url: str, messages: list, tools: list | None = None) -> dict:
    body = {"model": MODEL, "messages": messages, "stream": False}
    if tools:
        body["tools"] = tools
    resp = requests.post(url, json=body, timeout=180)
    resp.raise_for_status()
    return resp.json()["message"]


# ── Full tool-call cycle for one prompt ───────────────────────────────────────

def run_prompt(url: str, prompt: str) -> tuple[str, bool]:
    """
    Returns (reply_text, tool_was_called).
    """
    messages = [{"role": "user", "content": prompt}]

    # First turn — model may call get_current_time
    msg = chat(url, messages, tools=TOOLS)
    tool_calls = msg.get("tool_calls") or []

    if not tool_calls:
        return msg.get("content", ""), False

    # Push assistant turn with tool_calls into history
    messages.append({
        "role": "assistant",
        "content": msg.get("content", ""),
        "tool_calls": tool_calls,
    })

    # Execute every requested tool and append results
    for call in tool_calls:
        name = call.get("function", {}).get("name", "")
        result = execute_tool(name)
        if result is not None:
            messages.append({"role": "tool", "content": result})

    # Second turn — model summarises the tool result
    msg2 = chat(url, messages)
    return msg2.get("content", ""), True


# ── Assertions ────────────────────────────────────────────────────────────────

def assert_reply(reply: str, prompt: str) -> list[str]:
    failures = []
    now = datetime.datetime.now()

    if not reply.strip():
        failures.append("reply is empty")
        return failures

    year = str(now.year)
    if year not in reply:
        failures.append(f"current year {year!r} not found in reply")

    if not re.search(r"\d{1,2}:\d{2}", reply):
        failures.append("no HH:MM time pattern found in reply")

    # Prompts that mention date should also include today's month and day
    if "date" in prompt.lower():
        month_num  = str(now.month)
        month_name = MONTH_NAMES[now.month]
        day = str(now.day)
        if month_num not in reply and month_name not in reply:
            failures.append(f"month ({month_num} or {month_name!r}) not found in reply")
        if day not in reply:
            failures.append(f"current day {day!r} not found in reply")

    return failures


# ── Main ──────────────────────────────────────────────────────────────────────

def main():
    global MODEL
    parser = argparse.ArgumentParser(description="Test get_current_time Ollama tool")
    parser.add_argument("--url", default=OLLAMA_URL, help="Ollama API base URL")
    parser.add_argument("--model", default=MODEL, help="Model to use")
    args = parser.parse_args()

    MODEL = args.model

    print(f"Model : {MODEL}")
    print(f"URL   : {args.url}")
    print(f"Date  : {datetime.datetime.now().strftime('%B %d, %Y %I:%M:%S %p')}")
    print("=" * 60)

    passed = failed = 0

    for i, prompt in enumerate(PROMPTS, 1):
        print(f"\n[{i}/5] {prompt!r}")
        try:
            reply, tool_called = run_prompt(args.url, prompt)
            print(f"  Tool called : {'yes' if tool_called else 'NO — model skipped tool!'}")
            print(f"  Reply       : {reply!r}")

            if not tool_called:
                print("  FAIL: model did not call get_current_time")
                failed += 1
                continue

            failures = assert_reply(reply, prompt)
            if failures:
                for f in failures:
                    print(f"  FAIL: {f}")
                failed += 1
            else:
                print("  PASS")
                passed += 1

        except requests.exceptions.ConnectionError:
            print(f"  ERROR: cannot reach Ollama at {args.url}")
            failed += 1
        except Exception as e:
            print(f"  ERROR: {e}")
            failed += 1

    print(f"\n{'=' * 60}")
    print(f"Results: {passed} passed, {failed} failed out of {len(PROMPTS)}")
    sys.exit(0 if failed == 0 else 1)


if __name__ == "__main__":
    main()
