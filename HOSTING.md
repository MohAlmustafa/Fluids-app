# Hosting the Drilling Fluids App on your own https site

The app is a folder of static files. Hosting it over https is what lets your phone install it, cache it for offline use,
ask the browser for persistent storage, and compute the job-file checksum with the browser's built-in Web Crypto.
The host only serves the files. Your jobs, samples and results are never sent to it.

Menu names on GitHub and Cloudflare change from time to time. The steps below show the idea; if a button has moved, look for the nearest match.

## What to upload
Upload the contents of this folder (not the folder itself):

    index.html            the app
    sw.js                 offline cache
    manifest.webmanifest  install information
    icon-192.png, icon-512.png
    _headers              security headers (Cloudflare Pages and Netlify read it; GitHub Pages ignores it)
    .nojekyll             tells GitHub Pages to serve the files as they are

The `source` folder, `README.txt` and this guide are optional. Leave them out of the site if you prefer.

## Option A: GitHub Pages (free)
1. Create a free GitHub account and sign in.
2. Create a new repository, for example `fluids-app`. Choose Public. Free accounts can only publish Pages from a public repository.
3. Open the repository, choose Add file, then Upload files, and drag in the files listed above. Choose Commit changes.
4. Open Settings, then Pages. Under Build and deployment, set Source to Deploy from a branch, Branch to `main`, folder to `/ (root)`, and Save.
5. After a minute or two the page shows your address, in the form `https://YOUR-NAME.github.io/fluids-app/`. Open it.

Public means anyone with the address can read the files. The files contain the app code and the salt table values copied from the M-I Mud Manual. They contain none of your jobs. Choose a repository name that has no company, well or field name in it.

## Option B: Cloudflare Pages (free)
1. Create a free Cloudflare account and sign in.
2. Open Workers and Pages, choose Create, then Pages, then Upload assets (Direct Upload).
3. Name the project, for example `fluids-app`, and drag in the folder contents listed above. Choose Deploy.
4. Your address is `https://fluids-app.pages.dev` (or similar). Open it.
5. Optional: Cloudflare Access can restrict who can open the address. Cloudflare reads the `_headers` file, which adds security headers.

## Check that it works (2 minutes)
1. Open the address on the phone. You should see the Job setup screen with "Offline ready" in the status strip.
2. Open Results and export. Under Backup, "Persistent storage" shows On, Not granted or Unknown. See "Storage" below.
3. Wait 10 seconds, switch the phone to airplane mode, close the app and open it again. It should open and still show your job.
4. On Results and export, press Export job file. Open the downloaded `.dfjob.json` in a text editor: the `checksum` block should say `SHA-256`.

## Install on the phone
- **Android, Chrome:** open the menu (three dots) and choose Install app or Add to Home screen.
- **iPhone or iPad, Safari:** use Safari (not another browser). Tap Share, then Add to Home Screen, then Add.
- **Laptop, Chrome or Edge:** click the install icon at the right end of the address bar.

Use the installed icon from then on. Opening the installed app and a browser tab can show separate stored data on some devices, so pick one and stay with it.

## Storage and backup
- Everything is stored in the browser's local database on that device. There is no cloud copy.
- The app asks the browser for persistent storage when it starts. Chrome on Android generally grants it to installed apps. Safari decides on its own.
- WebKit (Safari) states that it can clear site data for websites not used for about seven days, and that apps added to the Home Screen are exempt. Treat this as a reason to install the app and to export regularly, not as a guarantee.
- Export the job file after every important change, and move it by email or USB. The Backup chip turns amber when an export is overdue.
- Clearing the browser's site data deletes the jobs. Import the latest job file to restore them.

## Updating the app
1. Replace the files on the host with the new version (same names). In `sw.js` the version in the first line (now `dfapp-v0.10.1`) changes with each release.
2. Open the app on the phone with internet on, close it fully and open it again. The first open fetches the new version in the background; the second open uses it.
3. Your jobs are kept: an update changes the app files only.

## Privacy: what leaves the device
Nothing you enter leaves the device.
- The page makes no requests to any other address. It uses no analytics, no web fonts, no CDN and no third-party scripts.
- A content security policy built into `index.html` (`connect-src 'self'`) tells the browser to refuse any request to another address, so even a mistake in the code could not send data out.
- Calculations, saving, checksums and exports all run in the browser on the device.
- The host sees what any web server sees when files are fetched: the time, the device's network address and the browser type. It never sees job data.
- You can check this yourself: open the browser's developer tools, choose the Network tab, use the app, and confirm that the only requests are for the app's own files.
- Data moves only when you export a file and send it yourself.

## If something does not work
- **No install option:** the address must start with `https://` and the files must all be present. Reload once after the first visit.
- **Blank page:** check that `index.html` is at the top of the site, not inside a folder.
- **"Offline and not cached yet":** open the app once with internet on, wait for "Offline ready", then try again.
- **Checksum on a local copy:** opening `index.html` from a file or from plain `http://` on a network address works too: the app falls back to its own SHA-256 code when the browser's Web Crypto is not available.
