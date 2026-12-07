# 🎄 The Great Christmas Quiz

A live Christmas quiz. The host puts the game on a big screen. Everyone joins from their phone with a 6-digit PIN. When the host presses **Start**, a welcome show plays, and then 15 festive questions follow. Faster correct answers score more points, and the winners get "unwrapped" on a podium made of presents.

## Run it

You need Node.js 18 or newer. There is nothing else to install.

```
node server.js
```

- **Host screen:** http://localhost:3000/host
- **Players join at:** the home page, http://localhost:3000

## Change the questions

Edit [`quiz.js`](quiz.js). Each question has its text, a time limit, 2–4 answers (mark the right one with `correct: true`), and optionally `double: true`. Restart the server afterwards.

## Use your own welcome video

By default, an animated welcome show plays. It has a moonrise, Santa's sleigh, the players' names as baubles, and Jingle Bells. To play your own video instead, put an MP4 file at `public/intro.mp4`. It plays on the big screen and on every player's phone, and the quiz starts when it ends. The host can always press **Skip intro**.

## Put it online

Deploy this folder to any Node host, such as Render, using `render.yaml`. The start command is `node server.js`, and the app reads the port from the `PORT` setting, so it works there without changes.
