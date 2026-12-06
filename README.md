# Cogniscreen

## Backend setup

1. Create a Supabase project and run `supabase/schema.sql` in its SQL editor.
2. In Supabase Auth settings, turn off **Confirm email** so sign-up returns an active session. Set the project Site URL and add your local app origin plus the deployed origin ending in `/reset-password` to the allowed redirect URLs.
3. Copy `.env.example` to `.env` and fill the public Supabase URL/key and server Supabase URL/anon key. Add the Groq API key on the server only. Never use a service role key.
4. Install dependencies with `npm install`, then start locally with `npm run dev`.
5. Run `npm test` and `npm run build`. To check row isolation, follow the comments in `supabase/rls-test.sql` using two authenticated test users.
6. In Netlify, connect the repository and set the same environment variables in Site configuration. `netlify.toml` selects Nitro's Netlify preset. Do not deploy until your environment is configured.
