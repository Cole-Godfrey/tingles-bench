"""
FastAPI server for the hyper-realistic fictional stock market simulation.
Serves the frontend and provides WebSocket + REST endpoints for real-time data.
"""

import asyncio
import json
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse
import uvicorn

from market_engine import MarketEngine

engine = MarketEngine()


async def simulation_loop():
    while True:
        engine.step()
        await asyncio.sleep(1)


@asynccontextmanager
async def lifespan(app: FastAPI):
    task = asyncio.create_task(simulation_loop())
    yield
    task.cancel()


app = FastAPI(title="Big Pickle Market Simulation", lifespan=lifespan)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))


@app.get("/")
async def root():
    return FileResponse(os.path.join(BASE_DIR, "templates", "index.html"))


@app.get("/api/state")
async def get_state():
    return engine.get_state()


@app.get("/api/candles/{symbol}")
async def get_candles(symbol: str):
    return engine.get_candles(symbol.upper())


@app.get("/api/orderbook/{symbol}")
async def get_order_book(symbol: str):
    return engine.get_order_book(symbol.upper())


@app.get("/api/trades/{symbol}")
async def get_trades(symbol: str):
    return engine.get_trades(symbol.upper())


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()

    async def sender():
        while True:
            state = engine.get_state()
            await websocket.send_json({"type": "market_snapshot", **state})
            await asyncio.sleep(1)

    async def receiver():
        while True:
            data = await websocket.receive_text()
            req = json.loads(data)
            if req.get("type") == "subscribe":
                symbol = req.get("symbol", "").upper()
                if symbol and symbol in engine.tickers:
                    candles = engine.get_candles(symbol)
                    ob = engine.get_order_book(symbol)
                    trades = engine.get_trades(symbol)
                    await websocket.send_json({
                        "type": "historical",
                        "symbol": symbol,
                        "candles": candles,
                        "order_book": ob,
                        "trades": trades,
                    })

    try:
        await asyncio.gather(sender(), receiver())
    except (WebSocketDisconnect, asyncio.CancelledError):
        pass


if __name__ == "__main__":
    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=True)
