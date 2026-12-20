import json
from html import escape
import numpy as np
import pandas as pd
import plotly.graph_objects as go
from .dataset import numeric, stats, records
from .schemas import Result

colors = ["#EA580C", "#F59E0B", "#B64A19", "#F7C258", "#853D27", "#E79C74"]


def require(check, msg):
    if not check:
        raise ValueError(msg)


def plot(trace, title, x="", y=""):
    fig = go.Figure(
        trace,
        layout=dict(
            template="none",
            plot_bgcolor="#FFFCF6",
            paper_bgcolor="#FFFFFF",
            title_text=escape(title),
            colorway=colors,
            xaxis_title=escape(x),
            yaxis_title=escape(y),
        ),
    )
    return json.loads(fig.to_json())


def analyze(df, p):
    require(
        1 <= p.limit <= 50 and len(p.filters) <= 4,
        "Use up to 50 groups and four filters.",
    )
    for f in p.filters:
        require(f.column in df, "Unknown filter column.")
        df = df[df[f.column].astype(str).str.casefold() == f.value.casefold()]
    require(not df.empty, "No rows match these filters.")
    op, m, g, a = p.operation, p.metric, p.group, p.aggregation
    nums = numeric(df)
    scope = " · ".join(f"{f.column} = {f.value}" for f in p.filters)

    def result(answer, table, figure=None):
        return Result(
            answer=(scope + " — " if scope else "") + answer, table=table, figure=figure
        )

    if op == "summary":
        return result(
            f"{len(df):,} rows, {len(df.columns)} columns, {len(nums)} numeric. Found {df.isna().sum().sum():,} missing values and {df.duplicated().sum():,} duplicate rows.",
            stats(df),
        )
    if op == "missing":
        counts = df.isna().sum().sort_values(ascending=False)
        return result(
            f"{counts.sum():,} missing values across {(counts>0).sum()} columns.",
            [dict(Column=k, Missing=int(v)) for k, v in counts.items()],
        )
    if op == "correlation":
        require(len(nums) >= 2, "Select a dataset with at least two numeric columns.")
        corr = df[nums].corr()
        labels = list(map(escape, nums))
        index = "Variable"
        while index in nums:
            index += "*"
        return result(
            "Pearson correlations use complete pairs. Blank cells have insufficient variation or observations.",
            records(corr.rename_axis(index).reset_index()),
            plot(
                go.Heatmap(
                    x=labels,
                    y=labels,
                    z=corr.values.tolist(),
                    zmin=-1,
                    zmax=1,
                    colorscale=["#75422C", "#fff6e5", "#ea580c"],
                ),
                "Pearson correlation",
            ),
        )
    require(
        op != "unsupported",
        "Try asking for a total, a ranking, missing values or a correlation.",
    )
    if a != "count" or op in ("histogram", "scatter"):
        require(m in nums, "Name a numeric column for this calculation.")
    if op == "histogram":
        s = df[m].dropna()
        require(len(s) > 0, "No numbers to plot.")
        counts, edges = np.histogram(s, bins=min(20, max(1, int(len(s) ** 0.5))))
        rows = [
            dict(Start=l, End=h, Count=int(n))
            for l, h, n in zip(edges, edges[1:], counts)
        ]
        return result(
            f"{len(s):,} observations. Median {m} is {s.median():,.4g}.",
            rows,
            plot(
                go.Bar(
                    x=((edges[1:] + edges[:-1]) / 2).tolist(),
                    width=np.diff(edges).tolist(),
                    y=counts.tolist(),
                ),
                m + " distribution",
                m,
                "Rows",
            ),
        )
    if op == "scatter":
        require(g in nums and g != m, "Choose two different numeric columns.")
        pairs = df[[g, m]].dropna()
        require(len(pairs) > 0, "No complete pairs.")
        s = pairs.sample(min(1500, len(pairs)), random_state=1)
        return result(
            f"Showing {len(s):,} of {len(pairs):,} complete pairs. Table shows up to 50 points.",
            records(s.head(50)),
            plot(
                go.Scatter(x=s[g].tolist(), y=s[m].tolist(), mode="markers"),
                m + " vs " + g,
                g,
                m,
            ),
        )
    label = "Rows" if a == "count" else f"{a.title()} of {m}"
    if not g:
        require(op != "monthly", "Name a date column.")
        value = (
            len(df)
            if a == "count"
            else df[m].dropna().agg(a) if df[m].notna().any() else None
        )
        require(value is not None and np.isfinite(value), "No finite result.")
        return result(
            f"{label} is {value:,.6f}".rstrip("0").rstrip(".") + ".",
            [{label: value.item() if isinstance(value, np.generic) else value}],
        )
    require(g in df, "Choose an existing grouping column.")
    key = df[g]
    if op == "monthly":
        key = pd.to_datetime(
            key, errors="coerce", format="mixed", utc=True
        ).dt.strftime("%Y-%m")
    groups = df.groupby(key, sort=True, dropna=True)
    values = (
        groups.size()
        if a == "count"
        else groups[m].sum(min_count=1) if a == "sum" else groups[m].agg(a)
    )
    values = values.replace([np.inf, -np.inf], np.nan).dropna()
    require(len(values) > 0, "No matching groups. Check the values or date format.")
    if op == "monthly":
        values = values.tail(120)
    else:
        values = values.sort_values(ascending=p.ascending, kind="stable").head(p.limit)
        if p.chart == "line":
            values = values.sort_index()
    if g == label:
        label += " (value)"
    table = records(values.rename_axis(g).reset_index(name=label))
    x = [escape(str(i)) for i in values.index]
    y = values.tolist()
    title = label + " by " + g
    if op == "monthly" or p.chart == "line":
        trace = go.Scatter(
            x=x,
            y=y,
            mode="lines+markers",
            fill="tozeroy",
            fillcolor="rgba(245,158,11,.10)",
        )
        answer = f"{title} runs from {values.iloc[0]:,.2f} ({values.index[0]}) to {values.iloc[-1]:,.2f} ({values.index[-1]}) across {len(values)} displayed periods or groups."
    else:
        if p.chart == "pie":
            require(
                min(y) >= 0 and max(y) > 0,
                "Pie charts need nonnegative values with a positive total.",
            )
            trace = go.Pie(labels=x, values=y, hole=0.46)
        else:
            trace = go.Bar(
                x=x, y=y, marker_color=[colors[i % len(colors)] for i in range(len(y))]
            )
        position = "lowest" if p.ascending else "highest"
        measure = {
            "sum": "total",
            "count": "row count",
            "mean": "average",
            "max": "maximum",
            "min": "minimum",
            "median": "median",
        }[a]
        if a != "count":
            measure += " " + m
        answer = f"{values.index[0]} ranks first with the {position} {measure} ({y[0]:,.2f}). Showing {len(y)} of {len(groups)} groups."
    return result(answer, table, plot(trace, title, g, label))
