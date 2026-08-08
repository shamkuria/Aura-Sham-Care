# Routing guide

This directory contains the app’s file-based routes. In TanStack Start, each route is defined by a file in this folder, and the router generates the route tree automatically.

## Core routing rules

- Keep route files inside this folder.
- Use the file name to define the URL path.
- Do not create app router patterns from other frameworks such as Next.js page folders.
- The root layout lives in `src/routes/__root.tsx` and wraps the entire application.

## Route conventions

| File pattern | Example URL | Purpose |
| --- | --- | --- |
| `index.tsx` | `/` | Home page |
| `about.tsx` | `/about` | Standalone page |
| `users/index.tsx` | `/users` | Collection route |
| `users/$id.tsx` | `/users/123` | Dynamic segment route |
| `posts/{-$category}.tsx` | `/posts/health` or `/posts` | Optional segment route |
| `files/$.tsx` | `/files/*` | Catch-all route |
| `_layout.tsx` | Nested layout | Shared layout for child routes |
| `__root.tsx` | Global shell | Root application wrapper |

## Important notes

- `routeTree.gen.ts` is generated automatically and should not be edited manually.
- Route files should remain simple and focused on composition.
- Use shared components and logic in `src/components`, `src/lib`, and related folders instead of embedding too much logic directly in route files.

## Role-based route structure

The authenticated portion of the app is organized under the protected route group and uses role-aware access patterns. Keep the route logic aligned with the app’s permissions model so students, counselors, and administrators see the appropriate experience.

## Example workflow

When adding a new page:

1. Create the route file in `src/routes`.
2. Apply the correct route naming pattern.
3. Add any necessary layout or parent grouping.
4. Connect the page to the relevant navigation or user flow.
5. Validate that auth and role checks still behave correctly.

## Common pitfalls

- Creating `src/pages` or similar framework-specific directories by mistake
- Editing generated route files by hand
- Adding route logic that bypasses the project’s role-based access model
- Mixing layout and feature logic in a way that makes route files hard to maintain

## Related files

- `src/router.tsx` — router setup and configuration
- `src/routeTree.gen.ts` — generated route tree
- `src/routes/__root.tsx` — root application shell
- `src/routes/_authenticated/*` — protected application routes
