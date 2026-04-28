/** Yahoo Finance client (via backend proxy). */
import axios from "axios";
import { toYahooSymbol } from "@/lib/marketDetect";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export async function getQuoteSummary(symbol) {
  const sym = toYahooSymbol(symbol);
  const r = await axios.get(`${API}/yahoo/quote-summary`, { params: { symbol: sym }, timeout: 12000 });
  return r.data?.result || null;
}

export async function getQuoteLite(symbol) {
  const sym = toYahooSymbol(symbol);
  const r = await axios.get(`${API}/yahoo/quote`, { params: { symbol: sym }, timeout: 8000 });
  return r.data;
}

const v = (x) => (x && typeof x === "object" && "raw" in x ? x.raw : x);

/** Normalize Yahoo response into our shared shape. */
export function normalizeYahoo(result) {
  if (!result) return null;
  const p = result.price || {};
  const sd = result.summaryDetail || {};
  const fd = result.financialData || {};
  const ks = result.defaultKeyStatistics || {};
  const ap = result.assetProfile || {};
  const dp = v(p.regularMarketChangePercent);
  return {
    source: "yahoo",
    symbol: v(p.symbol) || result.symbol,
    name: v(p.longName) || v(p.shortName),
    exchange: v(p.exchangeName),
    industry: ap.industry || ap.sector,
    sector: ap.sector,
    description: ap.longBusinessSummary?.slice(0, 350),
    weburl: ap.website,
    country: ap.country,
    currency: v(p.currency),
    marketCap: v(p.marketCap),
    shareOutstanding: v(ks.sharesOutstanding) ? v(ks.sharesOutstanding) / 1e6 : null,
    quote: {
      c: v(p.regularMarketPrice),
      d: v(p.regularMarketChange),
      dp: dp != null ? dp * 100 : null,
      o: v(p.regularMarketOpen),
      h: v(p.regularMarketDayHigh),
      l: v(p.regularMarketDayLow),
      pc: v(p.regularMarketPreviousClose),
      v: v(p.regularMarketVolume),
    },
    fundamentals: {
      pe: v(sd.trailingPE),
      forwardPE: v(sd.forwardPE),
      beta: v(sd.beta),
      grossMargin: v(fd.grossMargins) != null ? v(fd.grossMargins) * 100 : null,
      profitMargin: v(fd.profitMargins) != null ? v(fd.profitMargins) * 100 : null,
      revGrowth: v(fd.revenueGrowth) != null ? v(fd.revenueGrowth) * 100 : null,
      debtEquity: v(fd.debtToEquity) != null ? v(fd.debtToEquity) / 100 : null,
      roe: v(fd.returnOnEquity) != null ? v(fd.returnOnEquity) * 100 : null,
      fcf: v(fd.freeCashflow),
      currentRatio: v(fd.currentRatio),
      eps: v(ks.trailingEps),
      epsGrowth: v(ks.earningsQuarterlyGrowth) != null ? v(ks.earningsQuarterlyGrowth) * 100 : null,
      bookValue: v(ks.bookValue),
      dividendYield: v(sd.dividendYield) != null ? v(sd.dividendYield) * 100 : null,
      week52High: v(sd.fiftyTwoWeekHigh),
      week52Low: v(sd.fiftyTwoWeekLow),
      avgVolume: v(sd.averageVolume),
    },
    analyst: {
      rating: fd.recommendationKey,
      target: v(fd.targetMeanPrice),
      targetHigh: v(fd.targetHighPrice),
      targetLow: v(fd.targetLowPrice),
      count: v(fd.numberOfAnalystOpinions),
    },
  };
}

/** Normalize Finnhub responses into the same shape. */
export function normalizeFinnhub({ symbol, profile, quote, metric, sentiment, recommendation, peers, news }) {
  const m = metric?.metric || {};
  return {
    source: "finnhub",
    symbol,
    name: profile?.name || symbol,
    exchange: profile?.exchange,
    industry: profile?.finnhubIndustry,
    sector: profile?.finnhubIndustry,
    description: null,
    weburl: profile?.weburl,
    country: profile?.country,
    currency: profile?.currency,
    marketCap: profile?.marketCapitalization ? profile.marketCapitalization * 1e6 : null,
    shareOutstanding: profile?.shareOutstanding,
    quote: quote
      ? { c: quote.c, d: quote.d, dp: quote.dp, o: quote.o, h: quote.h, l: quote.l, pc: quote.pc, v: null }
      : null,
    fundamentals: {
      pe: m.peTTM,
      forwardPE: null,
      beta: m.beta,
      grossMargin: m.grossMarginTTM,
      profitMargin: m.netProfitMarginTTM,
      revGrowth: m.revenueGrowth5Y,
      debtEquity: m["totalDebt/totalEquityAnnual"],
      roe: m.roeTTM,
      fcf: null,
      currentRatio: m.currentRatioAnnual,
      eps: m.epsTTM,
      epsGrowth: m.epsGrowth5Y,
      bookValue: m.bookValuePerShareAnnual,
      dividendYield: m.dividendYieldIndicatedAnnual,
      week52High: m["52WeekHigh"],
      week52Low: m["52WeekLow"],
      avgVolume: m["10DayAverageTradingVolume"] ? m["10DayAverageTradingVolume"] * 1e6 : null,
    },
    analyst: {
      rating: null,
      target: null,
      count: null,
      raw: recommendation,
    },
    sentiment,
    news,
    peers,
  };
}
