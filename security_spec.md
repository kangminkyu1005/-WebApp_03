# Security Specification: Robo Portfolio Database

This document details the security specification for the Robo Portfolio Firestore structures, ensuring strict Attribute-Based Access Control (ABAC) and preventing unauthorized tampering of dynamic portfolio content.

## 1. Data Invariants
- **Public Read Access**: Any user (signed in or anonymous) can read (`get`, `list`) all configuration settings, journey logs, skill tech stacks, core mindsets, and certificates so that the portfolio is fully viewable dynamically by the public.
- **Admin-Only Write Access**: Creating, updating, or deleting any configuration or portfolio entity is strictly guarded. Writes are authorized ONLY if:
  1. The user is authenticated.
  2. The authenticated user's email is exactly `"rotmxm@gmail.com"`.
  3. The email is verified (`request.auth.token.email_verified == true`).
- **Configuration Keys Schema**:
  - `portfolio_config/terminal` requires exact properties: `role`, `level`, `mission`, `skills`, `status`.
  - `portfolio_config/personal` requires exact properties: `name`, `title`, `bio`, `learningStatus`.
  - `portfolio_config/tech` requires `skills`.
- **Entity Constraints**:
  - `journey/{id}` needs `id`, `year`, `project`, `title`, `description`, `color`.
  - `mindsets/{id}` needs `id`, `text`, `checked`.
  - `certificates/{id}` needs `id`, `title`, `level`, `iconType`.

## 2. The "Dirty Dozen" Payloads (Aesthetic & Security Vector Tampering)
These payloads represent malicious queries or write vectors that MUST be blocked by security rules:

1. **Anonymous Terminal Injection**: Attempt to write to `portfolio_config/terminal` without signing in. (Outcome: Blocked)
2. **Untrusted User Spoofing**: Attempt to edit `portfolio_config/personal` as signed-in user `hacker@evil.com`. (Outcome: Blocked)
3. **Admin Unverified Email Hack**: Try to modify tech-stack with user email `rotmxm@gmail.com` but `email_verified: false` to spoof our administrator identity. (Outcome: Blocked)
4. **Malicious Journey Title Mutation**: Admin sets `title` on a journey to a 5MB string (Denial of Wallet payload size limit attack). (Outcome: Blocked)
5. **Ghost Field Poisoning (Terminal)**: Attempt to inject `isApprove: true` into `portfolio_config/terminal`. (Outcome: Blocked)
6. **Journey Orphan Modification**: Set `id` to reference a random system file or inject an invalid document ID variable. (Outcome: Blocked)
7. **Mindset Value Poisoning**: Signed-in non-admin modifies another user's mindset checked checkbox state. (Outcome: Blocked)
8. **Invalid Certificate Icon Type**: Inject an unapproved string type or unneeded fields inside a certificate payload. (Outcome: Blocked)
9. **Deletion of Root Config**: Hacker attempts to trigger `delete` on `portfolio_config/personal`. (Outcome: Blocked)
10. **Schema Keys Gap in Personal Config**: Saving profile config with missing `bio` attribute. (Outcome: Blocked)
11. **Journey Title Type Juggling**: Modify journey title as a boolean instead of standard string. (Outcome: Blocked)
12. **Malicious Mindset Size Exploit**: Send text consisting of over 500 characters within a mindset item checklist. (Outcome: Blocked)

## 3. Security Hardening & Test Verification Goals
All 12 malicious payloads must be rejected securely by the rules, keeping the database intact.
The rules will mandate that only `rotmxm@gmail.com` (verified) can modify documents.
