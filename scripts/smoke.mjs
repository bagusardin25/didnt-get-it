// Walks the whole path on a running site with three pretend phones.
// Usage: node scripts/smoke.mjs [site]
const site = process.argv[2] ?? "http://localhost:3210";
const phone = () => crypto.randomUUID();
const two = (n) => String(n).padStart(2, "0");
const now = new Date();
const day = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
let failed = 0;

async function call(method, path, device, body) {
  const began = performance.now();
  const response = await fetch(`${site}/api${path}`, {
    method,
    headers: { "content-type": "application/json", ...(device ? { "x-device": device } : {}) },
    body: body && JSON.stringify(body),
  });
  return { status: response.status, ms: Math.round(performance.now() - began), data: await response.json().catch(() => ({})) };
}

function check(name, ok, detail = "") {
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name} ${detail}`);
}

for (const path of ["/", "/new", "/class/demo", "/class/demo/after", "/class/demo/m/m-1042", "/class/demo/exam"]) {
  const response = await fetch(site + path);
  check(`page ${path}`, response.status === 200, String(response.status));
}

const [ana, ben, helper] = [phone(), phone(), phone()];
const made = await call("POST", "/classes", null, { name: "Smoke test" });
const code = made.data.code;
check("start a class", made.status === 200 && !!code, `${made.ms} ms`);

const tap = (device, secondsAgo) =>
  call("POST", `/classes/${code}/taps`, device, {
    id: crypto.randomUUID(),
    at: new Date(now.getTime() - secondsAgo * 1000).toISOString(),
    day,
  });
const [one, two_] = await Promise.all([tap(ana, 5), tap(ben, 20)]);
check("two phones, one moment", one.data.momentId && one.data.momentId === two_.data.momentId, `${one.ms} ms`);

const moment = one.data.momentId;
check("add words", (await call("PUT", `/moments/${moment}/words`, ana, { words: "Why zero?" })).status === 200);
const explained = await call("POST", `/moments/${moment}/explanations`, helper, { id: crypto.randomUUID(), text: "Because." });
check("a classmate explains", explained.status === 200);

const seen = await call("GET", `/moments/${moment}`, ben);
check("the other phone sees it", seen.data.count === 2 && seen.data.explanations?.[0]?.text === "Because.", `${seen.ms} ms`);
check("no phone ids leak", ![ana, ben, helper].some((id) => JSON.stringify(seen.data).includes(id)));

check("got it", (await call("PUT", `/moments/${moment}/status`, ana, { status: "got-it" })).status === 200);
check("off my exam list", (await call("GET", `/classes/${code}/exam`, ana)).data.moments?.length === 0);
check("still on the other list", (await call("GET", `/classes/${code}/exam`, ben)).data.moments?.length === 1);
check("a wrong link is refused", (await call("GET", "/classes/zzzzzzz/moments", ana)).status === 404);

console.log(failed ? `${failed} failed` : `all good, class ${code}`);
process.exit(failed ? 1 : 0);
