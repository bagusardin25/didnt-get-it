// Puts pretend classmates in a real class, to try it alone.
// Usage: node scripts/classmates.mjs <class code> [how many] [site]
const [code, many = "11", site = "http://localhost:3210"] = process.argv.slice(2);
if (!code) {
  console.error("Usage: node scripts/classmates.mjs <class code> [how many] [site]");
  process.exit(1);
}
const two = (n) => String(n).padStart(2, "0");
const now = new Date();
const day = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
const results = await Promise.all(
  Array.from({ length: Number(many) }, async (_, i) => {
    const response = await fetch(`${site}/api/classes/${code}/taps`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-device": crypto.randomUUID() },
      body: JSON.stringify({ id: crypto.randomUUID(), at: new Date(now.getTime() - i * 3000).toISOString(), day }),
    });
    return { status: response.status, ...(await response.json()) };
  }),
);
const moments = new Set(results.map((r) => r.momentId));
console.log(`${results.filter((r) => r.status === 200).length} taps sent, ${moments.size} moment(s):`, ...moments);
