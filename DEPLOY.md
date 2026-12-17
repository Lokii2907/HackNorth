# Deploy: backend on Render, frontend on Vercel

## 1. Backend (Render)
1. https://dashboard.render.com, sign in with GitHub.
2. New > Blueprint > pick `Lokii2907/HackNorth`.
3. Enter the three values it asks for:
   - `GROQ_API_KEY`: your key
   - `ACCESS_CODE`: a long phrase you choose (letters, numbers, hyphens)
   - `ALLOWED_ORIGINS`: `http://localhost:5173` for now
4. Apply, wait for "Live", and copy the URL, for example `https://traceguard-api.onrender.com`.
5. Check that `<that URL>/api/inbox` shows the emails.

## 2. Frontend (Vercel)
1. https://vercel.com/new, sign in with GitHub, import `HackNorth`.
2. Root Directory: `frontend` (framework preset: Vite).
3. Environment variable `VITE_API_URL` = the Render URL, with no slash at the end.
4. Deploy, and copy the site URL.

## 3. Connect them
In Render > traceguard-api > Environment, set `ALLOWED_ORIGINS` to the Vercel URL, with no slash at
the end, and save. It redeploys.

## Notes
- The site asks for the access code the first time you run a task.
- Saved replies, approvals and the audit log are lost when the server restarts.
- There is no Ollama backup on the server.
- A free server may sleep when idle; open the site a few minutes before a demo.
