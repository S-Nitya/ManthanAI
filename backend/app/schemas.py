from typing import Literal
from pydantic import BaseModel, Field, ConfigDict


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class Filter(Strict):
    column: str
    value: str


class Plan(Strict):
    operation: Literal[
        "summary",
        "missing",
        "correlation",
        "aggregate",
        "monthly",
        "histogram",
        "scatter",
        "unsupported",
    ]
    metric: str | None = None
    group: str | None = None
    aggregation: Literal["sum", "mean", "count", "min", "max", "median"] = "sum"
    chart: Literal["bar", "line", "pie"] = "bar"
    limit: int = 10
    ascending: bool = False
    filters: list[Filter] = Field(default_factory=list)


class Question(Strict):
    question: str = Field(min_length=1, max_length=500)


class Result(BaseModel):
    answer: str
    table: list[dict]
    figure: dict | None = None
    engine: str = "Pandas"


class Overview(BaseModel):
    name: str
    rows: int
    columns: list[str]
    numeric: list[str]
    missing: int
    duplicates: int
    preview: list[dict]
    stats: list[dict]
    ai: bool


class Upload(Overview):
    token: str
