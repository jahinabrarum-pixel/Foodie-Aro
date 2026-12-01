# Foodie Aro — Deployment & Integration Guide

## Architecture Summary
- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS v4 (`dist/` production bundle)
- **Database & Auth**: Firebase Cloud Firestore (`ai-studio-839839b0-f5c4-49e2-a071-c6cd6228622b`) + Firebase Authentication
- **Payment System**: Cash on Delivery (COD) only (`BDT`) with separate Order Status and Payment Status (`Pending` / `Paid`) tracking
- **Backend Server (`server.ts`)**: Express server on port `3000` handling:
  - Rate limiting on `/api/*`
  - Health checks and coupon validation

## Firebase Auth Providers
- Google Sign-In is active immediately.
- To enable Email & Password registration/login, verify **Email/Password** is enabled in Firebase Console → Authentication → Sign-in method.

## Deployment Notes
- Build static frontend with `npm run build` (outputs to `dist/`), with SPA fallback (`/* /index.html 200`).
- Run production server with `npm start` (`NODE_ENV=production node server.ts`).
