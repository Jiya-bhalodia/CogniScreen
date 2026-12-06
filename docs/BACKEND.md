# Backend implementation checklist

- [x] Database schema: idempotent Supabase tables, owner RLS policies, profile trigger, updated timestamps, invitation RPCs.
- [x] Supabase email/password auth, profile mapping, recovery password flow and session scoped activity drafts.
- [x] Results service CRUD and database row mapping.
- [x] Authenticated `/api/speech` Groq transcription route, rate limit and pure marker computation.
- [x] Authenticated `/api/score` Groq scoring route, input/output validation, merge and local fallback.
- [x] Care data and profiles use Supabase; journal comes from observations; exports include the user's rows; data deletion preserves the profile/auth account.
- [x] Connections use the existing Supabase table and invitation RPCs; links are copyable and email is not sent. Account linking does not grant cross-account care-data access.
- [x] Privacy copy updated, speech consent saved in profile preferences, Settings export and delete controls added.
- [x] Security headers, `.env.example`, and RLS test queries.
- [x] Unit tests added for speech markers, AI response validation/merging, and result mapping.
- [x] Run the unit tests, type-check, and production build after dependency installation.
- [x] Netlify build settings and backend setup instructions.

## Out of scope

Email delivery beyond Supabase's built-in password reset; life-story file uploads; social sign-in; notification delivery; sharing one account's data with another account; Hindi and Marathi.

## Verification notes

A real Supabase project is required to verify Auth settings, execute the schema, and test RLS and invitation RPC behavior. Groq calls require server credentials. Check-ins are aggregated from observations carrying `context.check_in` values; no check-ins are created automatically. The SQL in `supabase/rls-test.sql` describes testing user isolation from the Supabase SQL editor.
