---
layout: home
title: Home
---

# Base Python Data Science Monorepo

This repository is both:

1. a **learning platform** for understanding data science fundamentals from first principles
2. an **engineering platform** with reusable libraries in Python, TypeScript, C++, and Rust, shared contracts, and a static demos site

## Audience

### Users
Explore examples, run algorithms locally, and call functionality via API or messaging interfaces.

### Developers
Extend the core libraries, maintain multi-language implementations, and evolve OpenAPI-driven services and clients.

### Administrators / Operators
Run tests and lint locally, build the static demos site, and follow the CI/CD workflow.

## Repository structure

- `src/data-scratch-library`: core Python data science package (`dsl`)
- `src/data-scratch-matplotlib`: visualization examples
- `src/data-scratch-scrape`: scraping/data collection examples
- `src/data-scratch-node-library`: TypeScript/Node implementation
- `src/data-scratch-cpp-library`: C++ implementation
- `src/data-scratch-rust-library`: Rust implementation
- `site/`: static browser demos

## Start here

For full onboarding, setup, validation commands, and operations details, read the root repository guide:

- [`README.md`](../README.md)

Then follow module-level README files for component-specific setup and usage.

## Philosophy

- Prefer explainability over brevity.
- Prefer explicit instructions over clever shortcuts.
- Assume technical readers are new to this repository's structure.
