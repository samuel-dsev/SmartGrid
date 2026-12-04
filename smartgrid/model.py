"""Agendamento discreto de uma carga residencial com ciclo indivisível."""

from dataclasses import asdict, dataclass

# Cada amostra cobre uma hora inteira. Watts inteiros evitam erros de empate
# na comparação de custos (Wh × centavos/kWh). Só convertemos na saída.
BASE_W = (
    80,
    70,
    70,
    70,
    70,
    100,
    380,
    450,
    200,
    150,
    140,
    230,
    450,
    240,
    160,
    150,
    170,
    280,
    520,
    730,
    430,
    270,
    140,
    90,
)
CYCLE_W = (240, 120)
PRICE_CENTS = {"fora": 70, "intermediario": 110, "ponta": 170}


@dataclass(frozen=True)
class Schedule:
    earliest: int = 18
    deadline: int = 24
    usual: int = 18
    day: str = "util"

    def __post_init__(self):
        if self.day not in ("util", "livre"):
            raise ValueError("Escolha dia útil ou fim de semana/feriado.")
        if any(type(n) is not int for n in (self.earliest, self.deadline, self.usual)):
            raise ValueError("Os horários devem ser horas inteiras.")
        if not (
            0 <= self.earliest <= self.usual <= self.deadline - len(CYCLE_W)
            and self.deadline <= 24
        ):
            raise ValueError(
                "O ciclo habitual de duas horas deve caber na janela escolhida."
            )


EXAMPLES = {
    "flexivel": ("Noite flexível", Schedule()),
    "curto": ("Prazo curto", Schedule(deadline=20)),
    "sabado": ("Sábado em casa", Schedule(day="livre")),
}


def tariff_band(hour: int, day: str) -> str:
    if day == "util":
        if 18 <= hour < 21:
            return "ponta"
        if hour in (17, 21):
            return "intermediario"
    return "fora"


def demand(start: int) -> list[int]:
    profile = list(BASE_W)
    for offset, watts in enumerate(CYCLE_W):
        profile[start + offset] += watts
    return profile


def simulate_schedule(schedule: Schedule) -> dict:
    bands = [tariff_band(hour, schedule.day) for hour in range(24)]
    prices = [PRICE_CENTS[band] for band in bands]
    starts = range(schedule.earliest, schedule.deadline - len(CYCLE_W) + 1)

    def cycle_cost(start: int) -> int:
        return sum(watts * prices[start + i] for i, watts in enumerate(CYCLE_W))

    # A carga fixa tem custo idêntico em todas as opções. Minimizar o custo
    # do ciclo também minimiza o custo diário. min preserva o primeiro empate.
    best = min(starts, key=cycle_cost)
    before, after = demand(schedule.usual), demand(best)
    base_cost = sum(watts * price for watts, price in zip(BASE_W, prices))
    # 1.000 Wh/kWh e 100 centavos/real.
    usual_cost = (base_cost + cycle_cost(schedule.usual)) / 100_000
    best_cost = (base_cost + cycle_cost(best)) / 100_000
    return {
        "schedule": asdict(schedule),
        "best": best,
        "duration": len(CYCLE_W),
        "cycle_kwh": sum(CYCLE_W) / 1000,
        "energy": sum(after) / 1000,
        "usual_cost": usual_cost,
        "best_cost": best_cost,
        "savings": (cycle_cost(schedule.usual) - cycle_cost(best)) / 100_000,
        "bands": bands,
        "prices": [price / 100 for price in prices],
        "before_kw": [watts / 1000 for watts in before],
        "after_kw": [watts / 1000 for watts in after],
        "candidates": [{"start": h, "cost": cycle_cost(h) / 100_000} for h in starts],
    }
