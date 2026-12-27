"""What is sent to Gemini and how its answers are understood, without contacting Google."""

import base64
import json
from datetime import date
from decimal import Decimal

import httpx
import pytest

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


def read(handler):
    if not callable(handler):
        response = handler
        handler = lambda _: response  # noqa: E731
    reader = GeminiBillReader("secret-key", "some-model", httpx.MockTransport(handler))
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
