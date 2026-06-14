import importlib
import os
import sys

import pytest
from fastapi.testclient import TestClient


# ---------------------------------------------------------------------------
# Parser unit tests — exercise _parse_cors_origins directly with no env state
# ---------------------------------------------------------------------------

def _get_parser():
    import app.main as m
    return m._parse_cors_origins


def test_parse_cors_origins_uses_local_fallback_when_missing():
    parse = _get_parser()
    assert parse(None) == ["http://localhost:3000"]


def test_parse_cors_origins_uses_local_fallback_when_blank():
    parse = _get_parser()
    assert parse("   ") == ["http://localhost:3000"]


def test_parse_cors_origins_trims_and_deduplicates_valid_origins():
    parse = _get_parser()
    result = parse(" http://localhost:3000 , http://localhost:4000 , http://localhost:3000 ")
    assert result == ["http://localhost:3000", "http://localhost:4000"]


def test_parse_cors_origins_rejects_wildcard():
    parse = _get_parser()
    with pytest.raises(ValueError, match="wildcard"):
        parse("*")


def test_parse_cors_origins_rejects_non_http_or_relative_origin():
    parse = _get_parser()
    invalid_cases = [
        ("ftp://example.com", "scheme"),
        ("//example.com", "scheme"),
        ("http://:3000", "host"),
    ]
    for origin, expected_fragment in invalid_cases:
        with pytest.raises(ValueError, match=expected_fragment):
            parse(origin)


def test_parse_cors_origins_rejects_path_query_or_fragment():
    parse = _get_parser()
    invalid_cases = [
        ("http://localhost:3000/", "path"),
        ("http://localhost:3000/api", "path"),
        ("http://localhost:3000?x=1", "query"),
        ("http://localhost:3000#section", "fragment"),
    ]
    for origin, expected_fragment in invalid_cases:
        with pytest.raises(ValueError, match=expected_fragment):
            parse(origin)


# ---------------------------------------------------------------------------
# Integration tests — build an isolated app with a controlled env value
# ---------------------------------------------------------------------------

def _build_test_app(cors_origins: str) -> TestClient:
    """Return a TestClient for a fresh app instance using the given CORS value."""
    # Temporarily set env, reload the module, restore env.
    original = os.environ.get("CORS_ALLOW_ORIGINS")
    os.environ["CORS_ALLOW_ORIGINS"] = cors_origins

    # Remove cached module so import re-evaluates module-level code.
    for key in list(sys.modules.keys()):
        if key == "app.main" or key.startswith("app.main."):
            del sys.modules[key]

    try:
        import app.main as fresh_main
        client = TestClient(fresh_main.app)
    finally:
        if original is None:
            os.environ.pop("CORS_ALLOW_ORIGINS", None)
        else:
            os.environ["CORS_ALLOW_ORIGINS"] = original
        # Re-import original module for other tests
        for key in list(sys.modules.keys()):
            if key == "app.main" or key.startswith("app.main."):
                del sys.modules[key]
        importlib.import_module("app.main")

    return client


def test_cors_preflight_allows_configured_origin():
    client = _build_test_app("http://localhost:3000")
    response = client.options(
        "/health",
        headers={
            "Origin": "http://localhost:3000",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert response.headers.get("access-control-allow-origin") == "http://localhost:3000"


def test_cors_get_allows_configured_origin():
    client = _build_test_app("http://localhost:3000")
    response = client.get("/health", headers={"Origin": "http://localhost:3000"})
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:3000"


def test_cors_get_does_not_allow_unconfigured_origin():
    client = _build_test_app("http://localhost:3000")
    response = client.get("/health", headers={"Origin": "http://evil.example.com"})
    assert response.headers.get("access-control-allow-origin") != "http://evil.example.com"
