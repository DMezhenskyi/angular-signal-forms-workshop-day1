# Advanced Angular Signal Forms — Deep Dive

Hands-on workshop project (Angular 22, signal forms). One growing example: a checkout / order form.

## Getting started

```bash
npm install
npm start   # http://localhost:4200
```

## How the workshop works

- Each lab is a branch: `lab-1` … `lab-7`. Start a lab with `git checkout lab-1`.
- Tasks live as `TODO: Task N: ...` comments in the code — use your IDE's TODO panel to navigate them in order.
- You work only in `src/app/features/playground/`. The rest (fake backend, form inspector) is infrastructure.
- Stuck or need to catch up? Each lab has a reference implementation on `lab-N-solution`.

## Topics

| Lab | Topic |
| --- | ----- |
| 1 | Validation basics & field state |
| 2 | Structured models: groups |
| 3 | Array fields |
| 4 | Conditional logic (validation, disabled, hidden) |
| 5 | Custom sync validation (`validate`, `validateTree`) |
| 6 | Async validation & HTTP |
| 7 | Form submission & server errors |
