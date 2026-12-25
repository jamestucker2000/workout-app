# 10 PM Workout

A phone web app that runs a 30-minute bodyweight workout every evening. It shows an animated demo of every move, counts rests and tempo, and moves you to harder versions as your logged reps improve.

It has no accounts, server or tracking. Workouts and measurements are saved in the phone's own browser storage and leave it only when you export a backup.

## Run it on a computer

```bash
npm install
npm run dev
```

`npm test` runs the checks and `npm run build` creates the finished site in `dist`.

## Publish with GitHub Pages

1. In the repository, open **Settings > Pages** and set **Source** to **GitHub Actions**.
2. Push to `main`. The site publishes itself at `https://<username>.github.io/<repository>/`.

If the first run failed because Pages was off, open **Actions**, choose the run and press **Re-run all jobs**.

## Publish with Vercel instead

```bash
npx vercel --prod
```

Keep using one address. A new address starts with empty data, so move across with **Settings > Save a backup** and **Restore a backup**.

## Where things are

| Folder | Contents |
|---|---|
| `src/data` | Moves, progression ladders, weekly plan, milestones |
| `src/engine` | Progression rules, session building, dates and statistics |
| `src/animation` | The figure and the poses for every move |
| `src/screens` | The app's screens |
| `sw-template.js` | Offline support |

## Credits

The silent video that keeps older iPhones awake comes from [NoSleep.js](https://github.com/richtr/NoSleep.js) by Rich Tibbett (MIT licence).

General fitness guidance, not medical advice.
