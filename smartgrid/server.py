"""Aplicação WSGI local. O servidor serializa o acesso ao motor DSS nativo."""

import json
import logging
from dataclasses import asdict
from pathlib import Path
from urllib.parse import parse_qs

from .grid import power_flow
from .model import EXAMPLES, Schedule, simulate_schedule

WEB = Path(__file__).resolve().parent.parent / "web"
logger = logging.getLogger(__name__)
ASSETS = {
    "/": ("index.html", "text/html"),
    "/style.css": ("style.css", "text/css"),
    "/app.js": ("app.js", "text/javascript"),
    "/chart.js": ("chart.js", "text/javascript"),
    "/house.js": ("house.js", "text/javascript"),
    "/fonts/inter.ttf": ("fonts/inter.ttf", "font/ttf"),
}


def run_simulation(query: dict) -> dict:
    try:
        values = {key: int(query[key][0]) for key in ("earliest", "deadline", "usual")}
        day = query["day"][0]
    except (ValueError, KeyError) as error:
        raise ValueError(
            "Informe o tipo de dia e os três horários inteiros."
        ) from error
    schedule = Schedule(**values, day=day)
    result = simulate_schedule(schedule)
    result["before_grid"] = power_flow(result["before_kw"])
    result["after_grid"] = power_flow(result["after_kw"])
    return result


def application(environ, start_response):
    path = environ["PATH_INFO"]
    status, mime = "200 OK", "application/json"
    try:
        if environ["REQUEST_METHOD"] != "GET":
            status, data = "405 Method Not Allowed", {"error": "Use GET."}
        elif path in ASSETS:
            filename, mime = ASSETS[path]
            data = (WEB / filename).read_bytes()
        elif path == "/api/examples":
            data = {
                key: {"name": name, **asdict(settings)}
                for key, (name, settings) in EXAMPLES.items()
            }
        elif path == "/api/simulate":
            data = run_simulation(parse_qs(environ["QUERY_STRING"]))
        else:
            status, data = "404 Not Found", {"error": "Endereço desconhecido."}
    except ValueError as error:
        status, data = "400 Bad Request", {"error": str(error)}
    except Exception:
        logger.exception("Falha na simulação")
        status, data = (
            "500 Internal Server Error",
            {"error": "Falha ao executar o simulador. Consulte o terminal."},
        )

    body = (
        data
        if isinstance(data, bytes)
        else json.dumps(data, ensure_ascii=False).encode()
    )
    start_response(
        status,
        [
            ("Content-Type", mime + "; charset=utf-8"),
            ("X-SmartGrid-App", "fluxo-local"),
            ("Content-Length", str(len(body))),
            ("Cache-Control", "no-store"),
        ],
    )
    return [body]
