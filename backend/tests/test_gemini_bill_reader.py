"""What is sent to Gemini and how its answers are understood, without contacting Google."""

import base64
import json
from datetime import date
from decimal import Decimal

import httpx
import pytest

from app.core.config import Settings
from app.services.bill_reader import BillItem, BillReaderError
from app.services.gemini_bill_reader import GeminiBillReader

ANSWER = """{"is_bill": true, "currency": "INR", "merchant": "Cafe", "bill_date": "2026-01-15",
"total": 110.10, "tax": 10, "category": "Restaurants",
"items": [{"name": "Tea", "quantity": 2, "amount": 100.10}]}"""


def interaction(text: str, status: str = "completed") -> dict:
    return {
        "status": status,
        "steps": [
            {"type": "thought", "summary": []},
            {"type": "model_output", "content": [{"type": "text", "text": text}]},
        ],
    }


@pytest.fixture(autouse=True)
def pauses(monkeypatch) -> list[float]:
    """Records the pauses instead of waiting."""
    taken = []
    monkeypatch.setattr("app.services.gemini_bill_reader.time.sleep", taken.append)
    return taken


def read(handler, models=("some-model",)):
    if not callable(handler):
        response = handler
        handler = lambda _: response  # noqa: E731
    reader = GeminiBillReader("secret-key", models, httpx.MockTransport(handler))
    return reader.read(b"photo", "image/jpeg", ["Restaurants"])


def test_request_and_answer():
    requests = []

    def handler(request):
        requests.append(request)
        return httpx.Response(200, json=interaction(ANSWER))

    reading = read(handler)
    assert reading.is_bill
    assert (reading.merchant, reading.bill_date) == ("Cafe", date(2026, 1, 15))
    assert (reading.total, reading.tax) == (Decimal("110.10"), Decimal(10))
    assert reading.items == [BillItem("Tea", Decimal(2), Decimal("100.10"))]
    assert reading.category_name == "Restaurants"

    request = requests[0]
    assert request.headers["x-goog-api-key"] == "secret-key"
    assert "secret-key" not in str(request.url)
    body = json.loads(request.content)
    assert body["model"] == "some-model"
    assert body["store"] is False
    assert base64.b64decode(body["input"][1]["data"]) == b"photo"
    category = body["response_format"]["schema"]["properties"]["category"]
    assert category["enum"] == ["Restaurants", "None of these"]


def test_unusable_values_become_none():
    reading = read(
        httpx.Response(
            200,
            json=interaction(
                '{"is_bill": true, "bill_date": "15/01/2026", "total": "12", "tax": NaN,'
                ' "items": [{"name": null, "amount": 1}]}'
            ),
        )
    )
    assert reading.bill_date is reading.total is reading.tax is None
    assert reading.items == []


# Copied from what Google really answers to a wrong key.
WRONG_KEY = [{"error": {"code": 400, "details": [{"reason": "API_KEY_INVALID"}]}}]


@pytest.mark.parametrize(
    ("response", "message"),
    [
        (httpx.Response(400, json=WRONG_KEY), "GEMINI_API_KEY"),
        (httpx.Response(401, json={"error": {"code": "authentication"}}), "GEMINI_API_KEY"),
        (httpx.Response(404, json={"error": {"code": "model_not_found"}}), "GEMINI_MODEL"),
        (httpx.Response(429, json={"error": {"code": "rate_limit_exceeded"}}), "wait a minute"),
        (httpx.Response(429, json={"error": {"code": "quota_exceeded"}}), "tomorrow"),
        (httpx.Response(503, text="<html>"), "busy"),
        (httpx.Response(400, json={"error": {"code": "safety"}}), "could not read"),
        (httpx.Response(200, text="<html>"), "could not read"),
        (httpx.Response(200, json=[]), "could not read"),
        (httpx.Response(200, json=interaction(ANSWER, "incomplete")), "could not read"),
        (httpx.Response(200, json=interaction("Sorry")), "could not read"),
        (httpx.Response(200, json=interaction("[]")), "could not read"),
    ],
)
def test_failures_are_explained(response, message):
    with pytest.raises(BillReaderError, match=message):
        read(response)


def test_no_connection_is_explained():
    def handler(_):
        raise httpx.ReadTimeout("slow")

    with pytest.raises(BillReaderError, match="busy or not reachable"):
        read(handler)


def read_with(answers: dict[str, list[int]]) -> tuple[list[str], str]:
    """Give each model its status codes in turn. Returns who was asked, and the outcome."""
    asked = []

    def handler(request):
        model = json.loads(request.content)["model"]
        asked.append(model)
        status = answers[model].pop(0)
        return httpx.Response(status, json=interaction(ANSWER) if status == 200 else {})

    try:
        return asked, read(handler, list(answers)).merchant
    except BillReaderError as exc:
        return asked, str(exc)


def test_an_overloaded_model_is_replaced_by_the_next(pauses):
    assert read_with({"a": [503], "b": [429], "c": [404], "d": [200]}) == (list("abcd"), "Cafe")
    assert pauses == []


def test_busy_models_get_a_second_chance_but_used_up_ones_do_not(pauses):
    assert read_with({"a": [503, 503], "b": [429], "c": [500, 200]}) == (list("abcac"), "Cafe")
    assert len(pauses) == 1


def test_when_every_model_fails_the_reason_is_the_one_that_helps():
    asked, message = read_with({"a": [503, 503], "b": [429]})
    assert (asked, "busy" in message) == (list("aba"), True)
    asked, message = read_with({"a": [429], "b": [429]})
    assert (asked, "wait a minute" in message) == (list("ab"), True)


def test_a_refused_key_or_photo_is_not_sent_to_other_models():
    for status in (400, 401, 403):
        assert read_with({"a": [status], "b": [200]})[0] == ["a"]


def test_trying_stops_when_time_is_up(monkeypatch):
    clock = iter([0, 0, 29, 59.5])
    monkeypatch.setattr("app.services.gemini_bill_reader.time.monotonic", lambda: next(clock))
    asked, message = read_with({"a": [503], "b": [503], "c": [200]})
    assert (asked, "busy" in message) == (list("ab"), True)


def test_models_are_tried_in_order_and_once():
    settings = Settings(
        database_url="postgresql://localhost/x",
        jwt_secret_key="x" * 40,
        gemini_model="b",
        gemini_fallback_models="a, b,,c",
    )
    assert settings.gemini_models == ["b", "a", "c"]
