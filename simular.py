"""Entrada do simulador. Execute diretamente ou pelo iniciar.cmd."""

import argparse
import webbrowser
from urllib.request import urlopen
from wsgiref.simple_server import make_server

from smartgrid.server import application


def main():
    parser = argparse.ArgumentParser(description="Laboratório local de Smart Grid")
    parser.add_argument(
        "--port", type=int, default=8765, help="porta local (padrão 8765)"
    )
    parser.add_argument(
        "--no-browser", action="store_true", help="iniciar sem abrir navegador"
    )
    args = parser.parse_args()
    try:
        server = make_server("127.0.0.1", args.port, application)
    except OSError as error:
        url = f"http://127.0.0.1:{args.port}/"
        if not args.no_browser:
            try:
                with urlopen(url, timeout=2) as response:
                    if response.headers.get("X-SmartGrid-App") == "fluxo-local":
                        webbrowser.open(url)
                        return
            except OSError:
                pass
        parser.exit(
            1,
            f"Não foi possível abrir a porta {args.port}. Use --port 8766.\n{error}\n",
        )
    with server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print(f"SmartGrid | {url} | Ctrl+C para encerrar.", flush=True)
        if not args.no_browser:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
