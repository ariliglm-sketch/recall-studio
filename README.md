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
| `media/` | Lesson audio, about 52 MB |
| `icons/` | App icons |

## Put it online (pick one)

Any static web host works, as long as it uses **https**. Installing and offline mode only work over https.

**Netlify Drop (easiest, no setup)**
1. Go to https://app.netlify.com/drop and sign in or create a free account.
2. Drag this whole `recall-studio-app` folder onto the page.
3. You get an address like `https://something.netlify.app`. Rename it in **Site settings**, or connect your own domain.
4. To update the app later, drag the folder onto the site's **Deploys** page.

**GitHub Pages**
1. Create a repository and upload the contents of this folder.
2. In **Settings → Pages**, publish from the `main` branch, root folder.
3. The app is then at `https://<your-account>.github.io/<repository>/`.

**Your organization's web server**
Upload the folder to any https location, for example `https://example.org/recall/`. No server code is needed.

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
