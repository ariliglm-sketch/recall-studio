# Recall Studio: installable app

Recall Studio is a Progressive Web App (PWA). Once it's online at an `https://` address, people install it straight from their phone's browser. There's no app store. It works on iPhone, iPad, Android, and Windows or Mac computers.

## What's in this folder

| File | What it is |
|---|---|
| `index.html` | The app |
| `pwa.js` | Install prompts and offline lesson downloads |
| `sw.js` | The offline worker. It keeps the app on the device and plays saved lessons with no signal |
| `manifest.webmanifest` | App name, icon and colors used when it's installed |
| `course.json` | All lesson content: outlines, key ideas, flashcards, quizzes, questions |
| `media/` | Audio for the first 8 lessons (Building Your Theology, Apostles' Creed 1–4), about 150 MB |
| `icons/` | App icons |

## Where it lives

- **Live app:** https://ariliglm-sketch.github.io/recall-studio/
- **Source:** https://github.com/ariliglm-sketch/recall-studio (GitHub Pages serves the `main` branch, root folder)
- **Audio storage:** a GitHub Pages site holds at most about 1 GB, so the rest of the lesson audio lives in three companion repos on the same account, each published the same way: `recall-studio-audio-1`, `recall-studio-audio-2` and `recall-studio-audio-3`. Their files sit in a `media/` folder, and `course.json` points to them with paths like `../recall-studio-audio-2/media/WeBelieveInGod.Lesson1.m4a`. Because all four sites share the address `ariliglm-sketch.github.io`, offline saving works for every lesson.

To publish a change, commit it and push. GitHub rebuilds the site in about a minute:

```bash
git add -A && git commit -m "Describe the change" && git push
```

The folder also works on any other static https host, such as Netlify or an organization's own web server. Installing and offline mode only work over https.

## Install it on a phone

**iPhone or iPad (Safari):** open the address, tap the **Share** button, tap **Add to Home Screen**, then tap **Add**.

**Android (Chrome):** open the address, then tap **Install** when prompted. You can also tap the **⋮** menu and choose **Install app** (on some phones, **Add to Home screen**).

The app also shows these steps on its home screen until it's installed.

## Offline use

- The app itself works offline after its first launch.
- Lesson audio is saved per device when the learner taps **Save**, either on the home screen or in a lesson's Listen tab. This keeps downloads optional on limited data plans.
- Progress, flashcard boxes, quiz scores and reflection notes are stored on each device. They don't sync between devices.

## Updating content

- Edit `course.json` to change lesson text, or replace files in `media/`, then upload the folder again.
- Phones pick up changes the next time the app opens with an internet connection.
- If you rename or add a file in `media/`, learners who saved that lesson need to save it again.

## Permissions

The lesson audio and source material belong to Third Millennium Ministries (thirdmill.org). Their notice allows non-commercial use, but a public website or app redistributes their recordings. Confirm with Third Millennium before publishing it openly, or put the site behind a login for your own learners.
