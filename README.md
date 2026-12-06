# Portfolio

My personal portfolio website, showcasing my projects, skills, and experience.

## Tech Stack

PERN + TypeScript monorepo (npm workspaces):

- **client/** — React, Vite, Tailwind CSS v4, shadcn/ui
- **server/** — Node, Express, Prisma, PostgreSQL
- **shared/** — shared TypeScript types and Zod schemas

## Getting Started

```bash
git clone https://github.com/Nasrinjaha/protfolio.git
cd protfolio
npm install

cp server/.env.example server/.env   # then set DATABASE_URL
cp client/.env.example client/.env

npm run db:migrate -w @my-portfolio/server
npm run dev
```

Client: http://localhost:5173 · API: http://localhost:4000

## Scripts (root)

| Script              | Description                    |
| ------------------- | ------------------------------ |
| `npm run dev`       | Run shared, server, and client |
| `npm run build`     | Build all workspaces           |
| `npm run lint`      | Lint with ESLint               |
| `npm run format`    | Format with Prettier           |
| `npm run typecheck` | Type-check all workspaces      |

## Project Structure

```
protfolio/
├── client/   # React + Vite + shadcn/ui
├── server/   # Express + Prisma
│   └── prisma/
└── shared/   # Types + Zod schemas
```

## Contact

Feel free to reach out through GitHub: [@Nasrinjaha](https://github.com/Nasrinjaha)
