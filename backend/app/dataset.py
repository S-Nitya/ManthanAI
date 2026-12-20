import csv, io, json, os
from zipfile import ZipFile
import numpy as np
import pandas as pd
from fastapi import HTTPException
from .schemas import Overview

MAX = 5 * 1024 * 1024
ROWS, COLS = 50000, 60


def read(data, name):
    ext = name.lower().split(".")[-1]
    if len(data) > MAX:
        raise HTTPException(413, "Choose a file under 5 MiB.")
    try:
        if ext == "csv":
            if b"\0" in data:
                raise ValueError
            try:
                raw = data.decode("utf-8-sig")
            except UnicodeDecodeError:
                raw = data.decode("latin1")
            reader = csv.reader(io.StringIO(raw), strict=True)
            headers = next(reader)
            if not 1 <= len(headers) <= COLS or any(
                len(row) > len(headers) for row in reader
            ):
                raise ValueError
            df = pd.read_csv(io.StringIO(raw), nrows=ROWS + 1)
        elif ext in ("xls", "xlsx"):
            if ext == "xlsx":
                with ZipFile(io.BytesIO(data)) as z:
                    if (
                        len(z.filelist) > 300
                        or sum(f.file_size for f in z.filelist) > 24 * 1024**2
                    ):
                        raise HTTPException(
                            413,
                            "Workbook expands beyond the safe limit. Export a smaller CSV.",
                        )
                from openpyxl import load_workbook

                wb = load_workbook(
                    io.BytesIO(data), read_only=True, data_only=True, keep_links=False
                )
                try:
                    ws = wb.worksheets[0]
                    if (ws.max_row or 0) > ROWS + 1 or (ws.max_column or 0) > COLS:
                        raise ValueError
                    # Read only actual cells. Stop before allocating a sparse, oversized grid.
                    ws.reset_dimensions()
                    values = ws.values
                    headers = next(values)
                    if len(headers) > COLS:
                        raise ValueError
                    rows = []
                    for row in values:
                        if len(rows) >= ROWS or len(row) > len(headers):
                            raise ValueError
                        rows.append(row)
                    df = pd.DataFrame(rows, columns=headers)
                finally:
                    wb.close()
            else:
                if not data.startswith(bytes.fromhex("d0cf11e0a1b11ae1")):
                    raise ValueError
                import xlrd

                book = xlrd.open_workbook(file_contents=data, on_demand=True)
                sheet = book.sheet_by_index(0)
                headers = sheet.row_values(0)
                book.release_resources()
                if len(headers) > COLS or sheet.nrows > ROWS + 1:
                    raise ValueError
                df = pd.read_excel(io.BytesIO(data), nrows=ROWS + 1, engine="xlrd")
        else:
            raise HTTPException(415, "Use a CSV, XLSX or XLS file.")
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            422,
            "Cannot read this file. Check the header and format, or export a smaller CSV.",
        ) from None
    names = [str(h).strip() if h is not None else "" for h in headers]
    if (
        len(names) != len(df.columns)
        or len(set(names)) != len(names)
        or any(not n or len(n) > 80 for n in names)
    ):
        raise HTTPException(
            422,
            "Supply a unique, nonempty header of up to 80 characters for each column.",
        )
    if (
        df.empty
        or len(df) > ROWS
        or len(names) > COLS
        or df.memory_usage(deep=True).sum() > 20 * 1024**2
    ):
        raise HTTPException(
            422, "Use 1–50,000 rows, up to 60 columns and 20 MiB in memory."
        )
    df.columns = names
    for column in df.select_dtypes(include="object"):
        if df[column].astype(str).str.len().max() > 4096:
            raise HTTPException(422, "Shorten text cells to 4,096 characters or fewer.")
    return df.replace([np.inf, -np.inf], np.nan)


def records(frame):
    return json.loads(frame.to_json(orient="records", date_format="iso"))


def numeric(df):
    return list(df.select_dtypes(include="number").columns)


def stats(df):
    return [
        dict(
            Column=c,
            Type=str(s.dtype),
            Missing=int(s.isna().sum()),
            Unique=int(s.nunique()),
            **(
                {
                    k: float(v) if pd.notna(v) and np.isfinite(v) else None
                    for k, v in s.agg(["min", "mean", "median", "max"]).items()
                }
                if c in numeric(df)
                else dict(min=None, mean=None, median=None, max=None)
            )
        )
        for c, s in df.items()
    ]


def overview(df, name):
    return Overview(
        name=name,
        rows=len(df),
        columns=list(df),
        numeric=numeric(df),
        missing=int(df.isna().sum().sum()),
        duplicates=int(df.duplicated().sum()),
        preview=records(df.head(10)),
        stats=stats(df),
        ai=bool(os.getenv("OPENAI_API_KEY")),
    )
