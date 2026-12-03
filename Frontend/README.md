# MoMo ScamGuard AI — Next.js Frontend

## Run locally

```bash
npm install
```

Create `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

Then run:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Vercel

- Root Directory: `Frontend`
- Framework: Next.js
- Environment Variable: `NEXT_PUBLIC_API_URL=https://<your-render-service>.onrender.com`
- Redeploy after changing the environment variable.

Do not add the Groq API key to this application. All Groq credentials belong in Backend environment variables only.

## Connected API flow

- Upload: `POST /api/cases/upload`
- Context: `POST /api/v1/cases/{case_id}/context`
- Payment: `POST /api/v1/cases/{case_id}/payment`
- Network: `POST /api/v1/cases/{case_id}/network`
- Report: `GET /api/v1/cases/{case_id}/report`
