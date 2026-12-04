"""Adaptador do motor DSS. Cada chamada começa com o circuito inicial."""

from pathlib import Path

from opendssdirect import dss

CIRCUIT = Path(__file__).with_name("residencia.dss")


def power_flow(profile_kw: list[float]) -> dict:
    # O arquivo contém apenas instruções do projeto. Enviar o texto mantém o
    # diretório de trabalho independente do local onde o app foi iniciado.
    dss(CIRCUIT.read_text(encoding="utf-8"))
    voltage, measured_kw = [], []
    for hour, power in enumerate(profile_kw):
        dss.Loads.Name("residencia")
        dss.Loads.kW(power)
        dss.Solution.Hour(hour)
        dss.Solution.Solve()
        if not dss.Solution.Converged():
            raise RuntimeError(f"O fluxo de potência não convergiu às {hour:02d}h.")
        dss.Circuit.SetActiveBus("casa")
        voltage.append(dss.Bus.VMagAngle()[0])
        dss.Circuit.SetActiveElement("Load.residencia")
        measured_kw.append(dss.CktElement.Powers()[0])
    return {"volts": voltage, "kw": measured_kw}
