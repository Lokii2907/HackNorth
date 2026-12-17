"""One OpenAI-compatible chat client: Groq for the live demo, local Ollama as the backup.

Eval helpers, all off by default (environment variables):
  LLM_MIN_INTERVAL  seconds to leave between hosted API calls
  LLM_MAX_RETRIES   retries after HTTP 429 (default 3)
  LLM_CACHE=1       replay identical requests from data/llm_cache.json
"""
import hashlib
import json
import os
import threading
import time
from pathlib import Path

import httpx

CACHE_FILE = Path(__file__).parent / "data" / "llm_cache.json"
_lock = threading.Lock()
_last_call = 0.0


def _pace():
    global _last_call
    with _lock:
        wait = _last_call + float(os.getenv("LLM_MIN_INTERVAL", "0")) - time.monotonic()
        if wait > 0:
            time.sleep(wait)
        _last_call = time.monotonic()


def _cache_load():
    try:
        return json.loads(CACHE_FILE.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


class LLMError(RuntimeError):
    pass


def _config(provider):
    if provider == "groq":
        key = os.getenv("GROQ_API_KEY")
        if not key:
            raise LLMError("GROQ_API_KEY is not set (copy .env.example to .env)")
        model = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
        extra = {"reasoning_effort": "low"} if "gpt-oss" in model else {}
        url = os.getenv("GROQ_BASE_URL", "https://api.groq.com/openai/v1")
        return url, {"Authorization": f"Bearer {key}"}, model, 30, extra
    if provider == "ollama":
        url = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434/v1")
        return url, {}, os.getenv("OLLAMA_MODEL", "qwen2.5:1.5b"), 180, {}
    raise LLMError(f"Unknown LLM_PROVIDER '{provider}'")


def _call(provider, messages, tools):
    url, headers, model, timeout, extra = _config(provider)
    payload = {"model": model, "messages": messages, "tools": tools, "temperature": 0, **extra}
    use_cache = os.getenv("LLM_CACHE") == "1"
    if use_cache:
        # Tool-call ids are random per response; they are part of the key only through the history.
        key = hashlib.sha256(json.dumps([url, payload], sort_keys=True).encode()).hexdigest()
        with _lock:
            hit = _cache_load().get(key)
        if hit:
            return hit, model, True
    retries = int(os.getenv("LLM_MAX_RETRIES", "3"))
    try:
        for attempt in range(retries + 1):
            if provider != "ollama":
                _pace()
            r = httpx.post(f"{url}/chat/completions", json=payload, headers=headers, timeout=timeout)
            # "tool_use_failed" is Groq rejecting a malformed tool call from the model: worth one retry.
            bad_call = r.status_code == 400 and "tool_use_failed" in r.text
            too_long = r.status_code == 429 and float(r.headers.get("retry-after", 0)) > 120  # daily limit
            if (r.status_code != 429 and not bad_call) or attempt == retries or too_long:
                break
            if r.status_code == 429:
                time.sleep(min(float(r.headers.get("retry-after", 5)) + 1, 60 if retries > 3 else 30))
        r.raise_for_status()
        message = r.json()["choices"][0]["message"]
        if use_cache:
            with _lock:
                cache = _cache_load()
                cache[key] = message
                CACHE_FILE.write_text(json.dumps(cache, ensure_ascii=False), encoding="utf-8")
        return message, model, False
    except httpx.HTTPStatusError as e:
        raise LLMError(f"{provider} returned HTTP {e.response.status_code}: {e.response.text[:200]}") from e
    except (httpx.HTTPError, KeyError, IndexError, ValueError) as e:
        raise LLMError(f"{provider} request failed: {type(e).__name__}") from e


def chat(messages, tools):
    """Returns (assistant message, {"provider", "model", "fallback_used"})."""
    provider = os.getenv("LLM_PROVIDER", "groq")
    try:
        message, model, cached = _call(provider, messages, tools)
        return message, {"provider": provider, "model": model, "fallback_used": False, "cached": cached}
    except LLMError as primary:
        if provider == "ollama" or os.getenv("LLM_FALLBACK", "1") != "1":
            raise
        try:
            message, model, cached = _call("ollama", messages, tools)
        except LLMError as backup:
            raise LLMError(f"{primary}; backup also failed: {backup}") from backup
        return message, {"provider": "ollama", "model": model, "fallback_used": True, "cached": cached}
