import asyncio, os, secrets, time
from contextlib import asynccontextmanager
from threading import Lock, BoundedSemaphore
from fastapi import FastAPI, HTTPException, UploadFile, Header, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from .schemas import Plan, Question, Upload, Overview, Result
from .dataset import read, overview, MAX
from .analytics import analyze
from .agent import plan

sessions = {}
guard = Lock()
work = BoundedSemaphore(2)
TTL = 1800
calls = []


def expire():
    now = time.monotonic()
    with guard:
        for k in list(sessions):
            if now - sessions[k]["time"] >= TTL:
                del sessions[k]


@asynccontextmanager
async def lifespan(app):
    async def sweep():
        while True:
            await asyncio.sleep(60)
            expire()

    task = asyncio.create_task(sweep())
    yield
    task.cancel()
    sessions.clear()


app = FastAPI(title="ManthanAI", lifespan=lifespan)


@app.middleware("http")
async def limit(request: Request, call_next):
    if request.method == "POST":
        size = request.headers.get("content-length", "")
        if (
            not size.isdigit()
            or len(size) > 10
            or int(size) > (MAX + 8192 if request.url.path == "/upload" else 8192)
        ):
            return JSONResponse({"detail": "Request too large or missing length."}, 413)
        if not work.acquire(False):
            return JSONResponse({"detail": "Busy. Retry shortly."}, 429)
        try:
            response = await call_next(request)
        finally:
            work.release()
    else:
        response = await call_next(request)
    response.headers["Cache-Control"] = "no-store"
    return response


app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("FRONTEND_ORIGIN", "http://localhost:3000").rstrip("/")],
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)


def session(authorization: str = Header(default="")):
    expire()
    token = authorization.removeprefix("Bearer ")
    with guard:
        s = sessions.get(token)
        if not s or token == authorization:
            raise HTTPException(401, "Session expired. Upload your dataset again.")
        s["time"] = time.monotonic()
        return s


@app.get("/health")
def health():
    return {"status": "ok", "ai": bool(os.getenv("OPENAI_API_KEY"))}


@app.post("/upload")
def upload(file: UploadFile) -> Upload:
    name = (file.filename or "upload")[-150:]
    df = read(file.file.read(MAX + 1), name)
    info = overview(df, name)
    expire()
    token = secrets.token_urlsafe(32)
    with guard:
        if (
            len(sessions) >= 24
            or sum(s["size"] for s in sessions.values())
            + df.memory_usage(deep=True).sum()
            > 96 * 1024**2
        ):
            raise HTTPException(503, "Session capacity reached. Please retry later.")
        sessions[token] = dict(
            token=token,
            time=time.monotonic(),
            data=df,
            size=df.memory_usage(deep=True).sum(),
            info=info,
            last=None,
            lock=Lock(),
        )
    return Upload(**info.model_dump(), token=token)


@app.delete("/dataset")
def clear(s=Depends(session)):
    with guard:
        sessions.pop(s["token"], None)
    return {"cleared": True}


@app.get("/dataset")
def dataset(s=Depends(session)) -> Overview:
    return s["info"]


@app.get("/statistics")
def statistics(s=Depends(session)) -> list[dict]:
    return s["info"].stats


def calculate(df, p):
    try:
        return analyze(df, p)
    except ValueError as e:
        raise HTTPException(422, str(e)[:180]) from None
    except Exception:
        raise HTTPException(
            422, "Cannot calculate this combination. Check the columns."
        ) from None


@app.post("/chart")
def chart(p: Plan, s=Depends(session)) -> Result:
    return calculate(s["data"], p)


@app.post("/chat")
def ask(body: Question, s=Depends(session)) -> Result:
    with guard:
        now = time.monotonic()
        calls[:] = [t for t in calls if now - t < 60]
        if len(calls) >= 30:
            raise HTTPException(429, "Question limit reached. Please wait a minute.")
        calls.append(now)
    with s["lock"]:
        try:
            p, engine = plan(s["data"], body.question, s["last"])
        except ValueError as e:
            raise HTTPException(422, str(e)[:180]) from None
        result = calculate(s["data"], p)
        result.engine = engine
        s["last"] = p
        return result
