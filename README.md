# Quorum: a live quiz game

A host puts the quiz on a big screen. Players join from their phones with a 6-digit PIN and answer in real time. Faster correct answers score more points, and answering several in a row gives a streak bonus.

## Run it

You need Node.js 18 or newer. There is nothing else to install.

```
node server.js
```

- **Host / create quizzes:** http://localhost:3000/host
- **Players join at:** the home page, http://localhost:3000

## Letting other people join

- **Same Wi-Fi:** the server prints a "network" address like `http://192.168.x.x:3000`. Players open that on their phones. The host screen shows it too. The first time you run it, Windows may ask whether Node.js can use the network. Allow it for private networks.
- **Over the internet:** deploy this folder to any Node host, such as Render, Railway or Fly.io. The start command is `node server.js`. The app reads the port from the `PORT` setting, so it works on those hosts without changes.

## Features

- Quiz editor: multiple choice (2–4 answers, one or more correct) and true/false questions, a time limit per question, double points, and an optional image URL
- Quiz library saved in your browser, with import/export as `.json` files
- Lobby that shows players as they join (click a name to remove that player)
- Countdown, live count of answers, a bar chart of answers when the correct one is shown, leaderboard between questions, and a podium at the end
- Players and host reconnect automatically if they refresh the page

## Files

- `server.js`: game server (rooms, PINs, timing, scoring, live updates)
- `public/index.html`: player join and play screen
- `public/host.html`: quiz library, editor and host screen
- `public/style.css`: visual design
