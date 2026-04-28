/**
 * Finnhub client — calls our backend proxy.
 * If user provided their own key in Settings (localStorage), it's forwarded.
 */
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api/finnhub`;

function k(state) {
  return state?.settings?.finnhubKey || undefined;
}

export async function getProfile(symbol, state) {
  const r = await axios.get(`${API}/profile`, { params: { symbol, key: k(state) } });
  return r.data;
}
export async function getQuote(symbol, state) {
  const r = await axios.get(`${API}/quote`, { params: { symbol, key: k(state) } });
  return r.data;
}
export async function getMetric(symbol, state) {
  const r = await axios.get(`${API}/metric`, { params: { symbol, key: k(state) } });
  return r.data;
}
export async function getNews(symbol, state, days = 14) {
  const to = new Date();
  const from = new Date();
  from.setDate(to.getDate() - days);
  const fmt = (d) => d.toISOString().slice(0, 10);
  const r = await axios.get(`${API}/news`, {
    params: { symbol, from: fmt(from), to: fmt(to), key: k(state) },
  });
  return r.data;
}
export async function getNewsSentiment(symbol, state) {
  const r = await axios.get(`${API}/news-sentiment`, { params: { symbol, key: k(state) } });
  return r.data;
}
export async function getInsiderSentiment(symbol, state) {
  const to = new Date();
  const from = new Date();
  from.setMonth(to.getMonth() - 6);
  const fmt = (d) => d.toISOString().slice(0, 10);
  const r = await axios.get(`${API}/insider-sentiment`, {
    params: { symbol, from: fmt(from), to: fmt(to), key: k(state) },
  });
  return r.data;
}
export async function getRecommendation(symbol, state) {
  const r = await axios.get(`${API}/recommendation`, { params: { symbol, key: k(state) } });
  return r.data;
}
export async function getPeers(symbol, state) {
  const r = await axios.get(`${API}/peers`, { params: { symbol, key: k(state) } });
  return r.data;
}
