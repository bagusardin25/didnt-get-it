# Didn't Get It

**Tap when you're lost. A classmate who got it explains it once, for everyone who didn't.**

[Live app](https://didnt-get-it.vercel.app) · [Demo class](https://didnt-get-it.vercel.app/class/demo) · Built for [Cosmo Hacks 2026](https://cosmohacks.devpost.com/), College+ division

![In class, after class, and one explained moment](docs/screens.png)

## The problem

The lecturer asks "any questions?" and nobody speaks. In a survey of 417 students in large science classes, [47.7% said they never ask a question all semester](https://doi.org/10.1371/journal.pone.0243731).

Buttons that tell the lecturer "I'm confused" already exist. In one classroom app used by 29,511 students, the private *bookmark* button was clicked [ten times more often](https://rene.kizilcec.com/wp-content/uploads/2020/06/chen2020confusion.pdf) than the "I don't understand" button that goes to the lecturer. Some bookmarks only marked key slides, but the authors also found that many students would rather save a confusing slide than send a message.

So this app doesn't report to the lecturer. It connects the students who were lost with a classmate who wasn't.

## How it works

1. **In class.** One big button. Tap when you stop following, then keep listening.
2. **After class.** See where you got lost and how many others did too. Nobody sees names.
3. **One explanation.** Someone who got it explains it in text, a photo, or up to a minute of voice. Everyone who tapped there receives it.
4. **Before the exam.** Whatever you still don't get is your study list.

Any student can start a class and share the QR code. You scan it once per semester. There are no accounts.

## Try it

The [demo class](https://didnt-get-it.vercel.app/class/demo) works alone, and its classmates are simulated and labelled that way. For the real thing, [start a class](https://didnt-get-it.vercel.app/new) and open the link on two phones.

## Run it locally

You need Node 22.18 or newer and pnpm.

```bash
pnpm install
pnpm dev
```

Without `DATABASE_URL`, development uses a Postgres that runs inside the process and stores data in `.data/`.

```bash
pnpm verify                                # lint, tests, production build
node scripts/classmates.mjs <class code>   # add 11 pretend classmates to a class
node scripts/smoke.mjs <site>              # walk the whole path on a running site
```

## Technical decisions

| Decision | Why |
|---|---|
| Taps within 90 seconds of a moment's first tap join it | A plain rule we can explain and test. The first tap is a fixed anchor, so a moment can't drift through the lecture. |
| Each phone makes the id of its own taps | A tap can be sent twice without counting twice. |
| Taps are stored on the phone first | Lecture halls have bad signal. A late tap still lands at the minute it was made. |
| Class pages are saved on the phone after the first visit | A class opens in a lecture hall without signal. Getting new explanations and saving "Got it" still need a connection. |
| One lock per class and day while grouping | Phones that tap together end up in one moment, not several. |
| A random id per phone, never returned by the server | Nobody can link two taps to the same person. A test checks this. |
| Phones ask for news every 4 seconds | Simple, and fast enough for something you read after class. |
| Two hours without a tap start a new lecture | A morning lecture and an afternoon lab stay apart, and nobody has to set anything up. |
| Ten new classes an hour per network, and a daily limit on files | It keeps one script from filling the database. The network address is only stored as a hash that changes daily. |
| Two reports hide an explanation for everyone | A small safeguard, since there are no accounts to moderate. |

`server/store.ts` holds the rules, `lib/outbox.ts` the unsent taps, `lib/sessions.ts` the split into lectures, and `public/sw.js` the saved pages. `tests/` covers the first three.

**Stack:** Next.js, React, TypeScript, Tailwind CSS, Postgres (Neon), Vercel.

## Limits

- Grouping uses time, not meaning. Two people can tap in the same minute for different reasons.
- A class has to be opened once with signal before it works without it.
- A lecture with more than two quiet hours in the middle would show up as two.
- We haven't measured whether it improves understanding.

## Use of AI

The code was written with Claude Code, an AI coding assistant, under the author's direction and review. The app itself uses no AI. Explanations come from classmates.

## License

[MIT](LICENSE)
