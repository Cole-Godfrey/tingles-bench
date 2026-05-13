"""
Hyper-realistic fictional stock market simulation engine.
Simulates equities (5 tickers) and cryptocurrencies (3 tickers)
with realistic price dynamics, order books, market sessions, and news events.
"""

import asyncio
import math
import random
import time
from datetime import datetime, timezone
from enum import Enum
from typing import Optional
from dataclasses import dataclass, field, asdict
from collections import deque

import numpy as np


class AssetClass(Enum):
    EQUITY = "equity"
    CRYPTO = "crypto"


class MarketSession(Enum):
    CLOSED = "closed"
    PRE_MARKET = "pre_market"
    REGULAR = "regular"
    AFTER_HOURS = "after_hours"


@dataclass
class OrderBookLevel:
    price: float
    size: float


@dataclass
class Trade:
    time: float
    price: float
    size: float
    side: str


@dataclass
class Candle:
    time: int
    open: float
    high: float
    low: float
    close: float
    volume: float


class Ticker:
    def __init__(self, symbol: str, name: str, asset_class: AssetClass,
                 base_price: float, volatility: float, drift: float,
                 min_tick: float, lot_size: float, market_cap: float,
                 description: str, jump_intensity: float = 0,
                 jump_mean: float = 0, jump_std: float = 0):
        self.symbol = symbol
        self.name = name
        self.asset_class = asset_class
        self.base_price = base_price
        self.volatility = volatility
        self.drift = drift
        self.min_tick = min_tick
        self.lot_size = lot_size
        self.market_cap = market_cap
        self.description = description
        self.jump_intensity = jump_intensity
        self.jump_mean = jump_mean
        self.jump_std = jump_std

        self.price = base_price
        self.open = base_price
        self.high = base_price
        self.low = base_price
        self.prev_close = base_price
        self.volume = 0.0
        self.ema = base_price
        self.variance = 0.0

        self.bids: list[OrderBookLevel] = []
        self.asks: list[OrderBookLevel] = []

        self.candles: deque[Candle] = deque(maxlen=390)
        self.current_candle: Optional[Candle] = None

        self.trades: deque[Trade] = deque(maxlen=100)
        self.news_impact = 0.0

        self._init_candle()
        self._generate_order_book()

    def _init_candle(self):
        now = int(time.time())
        minute = now - (now % 60)
        self.current_candle = Candle(
            time=minute, open=self.price, high=self.price,
            low=self.price, close=self.price, volume=0.0
        )

    def _generate_order_book(self):
        mid = self.price
        tick = self.min_tick

        self.bids = []
        self.asks = []

        for i in range(12):
            bid_price = round((mid - (i + 1) * tick * random.uniform(0.8, 1.5)) / tick) * tick
            ask_price = round((mid + (i + 1) * tick * random.uniform(0.8, 1.5)) / tick) * tick
            size_mult = 5000 / ((i + 1) ** 0.6)
            size = max(self.lot_size * 100, round(random.gauss(size_mult, size_mult * 0.3) / self.lot_size) * self.lot_size)
            self.bids.append(OrderBookLevel(price=bid_price, size=round(size)))
            size = max(self.lot_size * 100, round(random.gauss(size_mult, size_mult * 0.3) / self.lot_size) * self.lot_size)
            self.asks.append(OrderBookLevel(price=ask_price, size=round(size)))

        self.bids.sort(key=lambda x: -x.price)
        self.asks.sort(key=lambda x: x.price)

    def update_order_book(self):
        mid = self.price
        tick = self.min_tick
        spread_ticks = max(2, int(3 + abs(self.variance) * 12))
        spread = spread_ticks * tick

        for i, level in enumerate(self.bids):
            level.price = round((mid - spread * (i + 1) * random.uniform(0.85, 1.15)) / tick) * tick
            level.size = round(max(self.lot_size * 100, self.volume * random.uniform(0.0005, 0.005) / ((i + 1) ** 0.5)))

        for i, level in enumerate(self.asks):
            level.price = round((mid + spread * (i + 1) * random.uniform(0.85, 1.15)) / tick) * tick
            level.size = round(max(self.lot_size * 100, self.volume * random.uniform(0.0005, 0.005) / ((i + 1) ** 0.5)))

        self.bids.sort(key=lambda x: -x.price)
        self.asks.sort(key=lambda x: x.price)

    def snapshot(self) -> dict:
        return {
            "symbol": self.symbol,
            "name": self.name,
            "asset_class": self.asset_class.value,
            "price": round(self.price, 2),
            "change": round(self.price - self.prev_close, 2),
            "change_pct": round((self.price - self.prev_close) / self.prev_close * 100, 2),
            "high": round(self.high, 2),
            "low": round(self.low, 2),
            "open": round(self.open, 2),
            "prev_close": round(self.prev_close, 2),
            "volume": round(self.volume),
            "bid": round(self.bids[0].price, 2) if self.bids else None,
            "ask": round(self.asks[0].price, 2) if self.asks else None,
            "spread": round(self.asks[0].price - self.bids[0].price, 2) if self.bids and self.asks else 0,
            "market_cap": round(self.market_cap),
        }


class MarketEngine:
    TICKERS_CONFIG = [
        ("TECH", "Technova Industries", AssetClass.EQUITY, 145.80, 0.28, 0.12, 0.01, 1, 2.4e12,
         "Leading technology conglomerate specializing in AI, cloud computing, and semiconductor manufacturing."),
        ("NRG", "NovaStar Energy", AssetClass.EQUITY, 87.25, 0.35, 0.15, 0.01, 1, 8.5e11,
         "Renewable energy company with dominant positions in solar, wind, and next-generation battery storage."),
        ("HLTH", "Pioneer Health Corp", AssetClass.EQUITY, 210.40, 0.22, 0.10, 0.01, 1, 6.2e11,
         "Global healthcare leader pioneering gene therapies and digital health platforms."),
        ("FINT", "Atlas Financial Group", AssetClass.EQUITY, 56.90, 0.32, 0.11, 0.01, 1, 3.8e11,
         "Diversified financial services firm with leading positions in investment banking and wealth management."),
        ("CONS", "Verdant Consumer Goods", AssetClass.EQUITY, 42.15, 0.18, 0.08, 0.01, 1, 2.9e11,
         "Multinational consumer goods company with premium brands in food, beverage, and personal care."),
        ("BTCS", "Bitcoin Synthetic", AssetClass.CRYPTO, 87450.00, 0.55, 0.20, 0.01, 0.0001, 1.7e12,
         "Synthetic Bitcoin — decentralized digital currency with fixed supply cap.", 0.02, 0.0, 0.015),
        ("ETHS", "Ethereum Synthetic", AssetClass.CRYPTO, 4850.00, 0.60, 0.22, 0.01, 0.001, 5.8e11,
         "Synthetic Ethereum — smart contract platform powering decentralized applications.", 0.025, 0.0, 0.018),
        ("SOLS", "Solana Synthetic", AssetClass.CRYPTO, 185.50, 0.70, 0.25, 0.01, 0.01, 8.5e10,
         "Synthetic Solana — high-performance blockchain for scalable decentralized apps.", 0.03, 0.0, 0.022),
    ]

    NEWS_TEMPLATES = [
        "{company} Reports {adj} Q{q} Earnings, {dir} Estimates",
        "{company} Announces {adj} {product} Partnership",
        "{dir} {adj}: {company}'s {product} Trial Results",
        "{company} {dir} {adj} Market Share Guidance",
        "{company} Board Authorizes {adj} Share Buyback",
        "{company} Completes Acquisition of {product} Startup",
        "{company} Launches {adj} {product} Platform",
        "Analyst {dir} {company} Target, Citing {adj} Growth",
        "{company} {dir} Revenue Forecast, Shares {move}",
        "Regulatory {dir} for {company}'s {product} Division",
        "{company} Reports {adj} {product} Adoption Metrics",
        "Institutional {dir}: {company} Added to {adj} Index",
    ]

    PRODUCTS = ["AI", "Cloud", "Quantum", "Renewable", "Digital Health", "FinTech", "DeFi", "Web3", "Blockchain", "IoT", "Semiconductor", "EV"]
    ADJECTIVES = ["Record", "Strong", "Weak", "Mixed", "Surprising", "Transformative", "Breakthrough", "Strategic", "Robust"]
    DIRECTIONS = ["Beats", "Misses", "Exceeds", "Announces", "Launches", "Expands", "Accelerates"]
    MOVES = ["Surge", "Dip", "Rally", "Slide", "Jump", "Climb"]

    def __init__(self):
        self.tickers: dict[str, Ticker] = {}
        self.news_events: deque[dict] = deque(maxlen=50)
        self._step_count = 0
        self._setup_tickers()

    def _setup_tickers(self):
        for cfg in self.TICKERS_CONFIG:
            t = Ticker(*cfg)
            self.tickers[t.symbol] = t
            for _ in range(60):
                self._update_ticker(t, MarketSession.REGULAR, 1.0)
            t.prev_close = t.price

    def get_session(self) -> MarketSession:
        now = datetime.now(timezone.utc)
        if now.weekday() >= 5:
            return MarketSession.CLOSED
        mins = now.hour * 60 + now.minute
        if 570 <= mins < 960:
            return MarketSession.REGULAR
        elif 540 <= mins < 570:
            return MarketSession.PRE_MARKET
        elif 960 <= mins < 1020:
            return MarketSession.AFTER_HOURS
        else:
            return MarketSession.CLOSED

    def step(self, dt: float = 1.0):
        session = self.get_session()
        self._step_count += 1

        for ticker in self.tickers.values():
            self._update_ticker(ticker, session, dt)

        if self._step_count % 3 == 0:
            self._maybe_generate_news()

    def _update_ticker(self, ticker: Ticker, session: MarketSession, dt: float):
        if ticker.asset_class == AssetClass.EQUITY and session == MarketSession.CLOSED:
            return

        if ticker.asset_class == AssetClass.EQUITY:
            vol_mult = {MarketSession.REGULAR: 1.0, MarketSession.PRE_MARKET: 2.0, MarketSession.AFTER_HOURS: 2.5}.get(session, 1.0)
            now = datetime.now(timezone.utc)
            mins = now.hour * 60 + now.minute
            if 570 <= mins < 960:
                session_pos = (mins - 570) / 390
                vol_mult *= (0.6 + 0.8 * (2 * session_pos - 1) ** 2)
        else:
            vol_mult = 1.0

        ann_sec = math.sqrt(252 * 6.5 * 3600)
        sec_vol = ticker.volatility / ann_sec * vol_mult * math.sqrt(max(dt, 0.1))

        sec_drift = ticker.drift / (252 * 6.5 * 3600) * dt

        epsilon = np.random.normal(0, 1)
        ticker.variance = 0.94 * ticker.variance + 0.06 * (epsilon ** 2)
        vol = sec_vol * (0.3 + 0.7 * math.sqrt(ticker.variance / 0.0001)) if ticker.variance > 0.0001 else sec_vol

        ret = sec_drift + vol * epsilon
        ret -= 0.00003 * (ticker.price - ticker.ema) / ticker.price

        if ticker.asset_class == AssetClass.CRYPTO and ticker.jump_intensity > 0:
            if np.random.poisson(ticker.jump_intensity * dt) > 0:
                jump = np.random.normal(ticker.jump_mean, ticker.jump_std)
                ret += jump
                ret += np.random.exponential(0.005) * (1 if jump > 0 else -1)

        ticker.news_impact *= math.exp(-0.05 * dt)
        if abs(ticker.news_impact) > 0.00001:
            ret += ticker.news_impact * dt * 5

        new_price = ticker.price * (1 + ret)
        if new_price <= 0:
            new_price = ticker.min_tick
        new_price = round(new_price / ticker.min_tick) * ticker.min_tick

        base_vol = abs(ret) * 200000 if abs(ret) > 0.00001 else random.uniform(1000, 5000)
        ticker.volume += base_vol * dt

        now_ts = int(time.time())
        current_min = now_ts - (now_ts % 60)

        if current_min > ticker.current_candle.time:
            ticker.current_candle.close = ticker.price
            ticker.current_candle.high = max(ticker.current_candle.high, ticker.price)
            ticker.current_candle.low = min(ticker.current_candle.low, ticker.price)

            prev_candle_end = ticker.current_candle.time
            while current_min > prev_candle_end + 60:
                prev_candle_end += 60
                filler = Candle(prev_candle_end, ticker.price, ticker.price, ticker.price, ticker.price, 0)
                ticker.candles.append(filler)

            ticker.candles.append(ticker.current_candle)

            ticker.current_candle = Candle(
                time=current_min, open=new_price, high=new_price,
                low=new_price, close=new_price, volume=0.0
            )
            ticker.open = new_price
            ticker.high = new_price
            ticker.low = new_price
        else:
            ticker.current_candle.high = max(ticker.current_candle.high, new_price)
            ticker.current_candle.low = min(ticker.current_candle.low, new_price)
            ticker.current_candle.close = new_price
            ticker.current_candle.volume += base_vol * dt

        ticker.price = new_price
        ticker.high = max(ticker.high, new_price)
        ticker.low = min(ticker.low, new_price)
        ticker.ema = 0.999 * ticker.ema + 0.001 * new_price

        if self._step_count % 5 == 0:
            ticker.update_order_book()

        if random.random() < 0.3:
            ticker.trades.append(Trade(
                time=time.time(), price=new_price,
                size=max(ticker.lot_size, base_vol * random.uniform(0.5, 2)),
                side="buy" if epsilon > 0 else "sell"
            ))

    def _maybe_generate_news(self):
        if random.random() > 0.03:
            return

        symbol = random.choice(list(self.tickers.keys()))
        ticker = self.tickers[symbol]

        template = random.choice(self.NEWS_TEMPLATES)
        adj = random.choice(self.ADJECTIVES)
        direction = random.choice(self.DIRECTIONS)
        move = random.choice(self.MOVES)
        product = random.choice(self.PRODUCTS)
        q = random.randint(1, 4)

        headline = template.format(
            company=ticker.name, adj=adj, dir=direction,
            product=product, q=q, move=move
        )

        impact_pct = np.random.exponential(0.008) * random.choice([-1, 1])

        ticker.news_impact = impact_pct

        self.news_events.appendleft({
            "time": datetime.now(timezone.utc).strftime("%H:%M:%S"),
            "symbol": symbol,
            "headline": headline,
            "impact_pct": round(impact_pct * 100, 2),
            "direction": "positive" if impact_pct > 0 else "negative"
        })

    def get_state(self) -> dict:
        session = self.get_session()
        return {
            "tickers": {s: t.snapshot() for s, t in self.tickers.items()},
            "candles": {s: asdict(t.current_candle) for s, t in self.tickers.items()},
            "session": session.value,
            "time": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "news": list(self.news_events)[:10],
        }

    def get_candles(self, symbol: str) -> list[dict]:
        ticker = self.tickers.get(symbol)
        if not ticker:
            return []
        result = [asdict(c) for c in ticker.candles]
        if ticker.current_candle:
            result.append(asdict(ticker.current_candle))
        return result

    def get_order_book(self, symbol: str) -> dict:
        ticker = self.tickers.get(symbol)
        if not ticker:
            return {"bids": [], "asks": []}
        return {
            "bids": [{"price": round(l.price, 2), "size": round(l.size)} for l in ticker.bids],
            "asks": [{"price": round(l.price, 2), "size": round(l.size)} for l in ticker.asks],
        }

    def get_trades(self, symbol: str) -> list[dict]:
        ticker = self.tickers.get(symbol)
        if not ticker:
            return []
        return [asdict(t) for t in list(ticker.trades)[-20:]]
