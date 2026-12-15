const CACHE_KEY = "pocketledger.fx-cache.v1";

async function getNairaRate(base, target) {
  const response = await fetch(`https://open.er-api.com/v6/latest/${encodeURIComponent(base)}`);
  if (!response.ok) throw new Error("The NGN rate service is unavailable right now.");

  const data = await response.json();
  const rate = data.rates?.[target];
  if (data.result !== "success" || data.base_code !== base || !Number.isFinite(rate)) {
    throw new Error("No valid NGN exchange rate was returned.");
  }

  const date = data.time_last_update_unix
    ? new Date(data.time_last_update_unix * 1000).toISOString().slice(0, 10)
    : "not provided";
  return { rate, date, source: "ExchangeRate-API" };
}

async function getFrankfurterRate(base, target) {
  const url = `https://api.frankfurter.dev/v2/rate/${base.toLowerCase()}/${target.toLowerCase()}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error("Frankfurter is unavailable for this currency pair right now.");

  const data = await response.json();
  const validRate = Number.isFinite(data.rate)
    && data.base?.toUpperCase() === base
    && data.quote?.toUpperCase() === target;
  if (!validRate) throw new Error("No valid exchange rate was returned.");
  return { rate: data.rate, date: data.date || "not provided", source: "Frankfurter" };
}

export function getExchangeRate(base, target) {
  if (base === target) {
    return Promise.resolve({
      rate: 1,
      date: new Date().toISOString().slice(0, 10),
      source: "Same currency",
    });
  }

  // NGN pairs use a source that returns naira rates; other pairs use Frankfurter.
  return base === "NGN" || target === "NGN"
    ? getNairaRate(base, target)
    : getFrankfurterRate(base, target);
}

export function cachedRate(base, target) {
  try {
    const rates = JSON.parse(localStorage.getItem(CACHE_KEY) || "{}");
    return rates[`${base}:${target}`] || null;
  } catch {
    return null;
  }
}

export function cacheRate(base, target, result) {
  try {
    const rates = JSON.parse(localStorage.getItem(CACHE_KEY) || "{}");
    rates[`${base}:${target}`] = { ...result, savedAt: Date.now() };
    localStorage.setItem(CACHE_KEY, JSON.stringify(rates));
  } catch {
    // Ignore cache write errors so conversion can still use the fetched rate.
  }
}
