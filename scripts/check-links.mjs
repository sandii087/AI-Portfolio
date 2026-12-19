const links = [
  ["GitHub", "https://github.com/sandii087"],
  ["DevHub AI repo", "https://github.com/sandii087/devhub-ai"],
  ["PhysioMotion live", "https://physiomotion-ai-nine.vercel.app"],
  ["Mercor certificate verification", "https://work.mercor.com/learn/verify/MRC-2026-RPXCAHYD"],
  ["Live portfolio", "https://sandeep-ai-portfolio.vercel.app"],
  ["LinkedIn (may bot-block)", "https://www.linkedin.com/in/sandeep-yadav-321414229"],
];

let failures = 0;
for (const [label, url] of links) {
  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(15000),
      headers: { "User-Agent": "Mozilla/5.0 (link-check)" },
    });
    const ok = res.ok || [403, 429, 999].includes(res.status);
    console.log(`${ok ? "OK " : "BAD"}  ${String(res.status).padEnd(4)} ${label} — ${url}`);
    if (!ok) failures++;
  } catch (error) {
    console.log(`BAD  ---- ${label} — ${url} (${error.message})`);
    failures++;
  }
}
console.log(`\n${links.length - failures}/${links.length} links reachable or known bot-blocked.`);
process.exit(failures ? 1 : 0);
