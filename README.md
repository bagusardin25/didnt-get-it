# Didn't Get It

**Tap when you're lost. A classmate who got it explains it once, for everyone who didn't.**

[Demo video (2:13)](https://youtu.be/T2xqsPfyzLw) · [Live app](https://didnt-get-it.vercel.app) · [Demo class](https://didnt-get-it.vercel.app/class/demo) · Built for [Cosmo Hacks 2026](https://cosmohacks.devpost.com/), College+ division

![Tapping in class, the list after class, reading an explanation, and seeing that yours helped](docs/screens.png)

## The problem

The lecturer asks "any questions?" and nobody speaks. In a survey of 417 students in large science classes, [47.7% said they never ask a question all semester](https://doi.org/10.1371/journal.pone.0243731).

Buttons that tell the lecturer "I'm confused" already exist. In one classroom app used by 29,511 students, the private *bookmark* button was clicked [ten times more often](https://rene.kizilcec.com/wp-content/uploads/2020/06/chen2020confusion.pdf) than the "I don't understand" button that goes to the lecturer. Some bookmarks only marked key slides, but the authors also found that many students would rather save a confusing slide than send a message.

So this app doesn't report to the lecturer. It connects the students who were lost with a classmate who wasn't.

## How it works

1. **In class.** One big button. Tap when you stop following, then keep listening. You see how many others got lost in the same minute, never who. A photo of the board or just the slide number helps you remember it later, but neither is needed.
2. **After class.** Your spots are on one side, spots you could explain on the other. Didn't tap but didn't get it either? Join a spot with one tap. Two people can be lost by different things in the same minute, so each can add their own question.
3. **One explanation.** Someone who got it explains it in text, a photo, or up to a minute of voice. They see every question and photo from that minute, and everyone who was lost there receives the answer.
4. **"That helped."** Every person is a stroke, and a stroke turns yellow when that person gets it. Whoever explained sees "5 people got it because of you". Still unclear? Ask again and the spot reopens.
5. **Before the exam.** Whatever you still don't get is your study list, next to the spots where the class got stuck most. One button copies it into your own notes.

### Why someone would explain

An app like this fails if nobody explains, so most of the design is about that moment.

- People are asked right after someone helped them: "Someone explained this for you. Can you do one back?"
- The button says how many people it reaches, a minute is enough, and it is fine not to be completely sure.
- They find out that it worked, without points, rankings or names.
- A spot nobody explained stays on offer after the next lecture.
- Any spot can go to the class chat. The link preview shows the question and how many people are waiting.

Any student can start a class and share the link, the QR code or the class code. You join once per semester. There are no accounts.

## Try it

The [demo class](https://didnt-get-it.vercel.app/class/demo) works alone and takes about a minute. Its classmates are simulated and labelled that way. For the real thing, [start a class](https://didnt-get-it.vercel.app/new) and open the link on two phones.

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
| Tables are only prepared after they changed, not on every server start | Preparing them locks them. New servers start exactly when a whole class shows up, and used to block the phones that were already there. |
| A random id per phone, never returned by the server | Nobody can link two taps to the same person. A test checks this. |
| Thanks belong to one explanation, once per person | The author gets a true number, and the explanation that helped most comes first. |
| A follow-up question is stored apart from the first one | The first question still matches its explanation, and the spot goes back on the list. |
| Notifications are opt-in, silent, and only sent to known push services | They may arrive during a lecture. The address comes from the phone, so the server checks where it points. |
| Phones ask for news every 4 seconds | Simple, and fast enough for something you read after class. |
| Two hours without a tap start a new lecture | A morning lecture and an afternoon lab stay apart, and nobody has to set anything up. |
| Ten new classes an hour per network, and a daily limit on files | It keeps one script from filling the database. The network address is only stored as a hash that changes daily. |
| Two reports hide an explanation or a question for everyone | A small safeguard, since there are no accounts to moderate. |

`server/store.ts` holds the rules, `server/push.ts` the notifications, `lib/outbox.ts` the unsent taps, `lib/sessions.ts` the split into lectures, and `public/sw.js` the saved pages. `tests/` covers the first four.

**Stack:** Next.js, React, TypeScript, Tailwind CSS, Postgres (Neon), web-push, Vercel. The link previews use Schibsted Grotesk ([SIL Open Font License](assets/OFL.txt)).

## Limits

- Grouping uses time, not meaning. Two people can tap in the same minute for different reasons, and one explanation may answer only one of them. The other can say what is still unclear, which reopens the spot.
- There are no accounts, so a list stays in the browser it was made in. A list made in the browser inside a chat app doesn't show up in Chrome or Safari. The app says so in class and on the exam list.
- A class has to be opened once with signal before it works without it.
- A lecture with more than two quiet hours in the middle would show up as two.
- Notifications are a bonus. In our own runs in fresh Chrome profiles the push service accepted every message, but some didn't show up within 30 seconds. Turning them on for the first time can take a browser over half a minute, so that goes on in the background. iPhone browsers only allow them for apps added to the Home Screen. The start page and the "New" badge don't depend on them.
- We haven't measured whether it improves understanding, or whether people explain more because of the thanks.

## Use of AI

The code was written with Claude Code, an AI coding assistant, under the author's direction and review. The app itself uses no AI. Explanations come from classmates.

## License

[MIT](LICENSE)
