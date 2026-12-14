# Repository instructions

## Development and production

- Use `dev` for development. Merge feature and fix pull requests into `dev`.
- Reserve `main` for production releases. Never commit or push changes directly to `main`.
- Open production release pull requests with `dev` as the source branch and `main` as the target. Only `dev` may be merged into `main`.
- Merging into `main` triggers a production deployment to https://whitelightai.vercel.app/. Treat every merge into `main` as a production release.
