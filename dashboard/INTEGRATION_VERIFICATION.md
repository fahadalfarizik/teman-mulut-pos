# Integration verification — A26-CS124

Source: Xatria7/teman-mulut-ds at 794379d98b28653c9155a4689bef55c7d6302ce9.
This is a snapshot import, not a merge of the separate Git history. Personal names in interview references were generalized to protect the interviewee.

## Executed checks (integration workspace)
- Python unittest: 7 passed, including actual dummy relational dataset aggregate,
  7-day forecast, timezone, transaction totals, paid-only selection, auth forwarding
  to the approved origin, non-success and redirect rejection.
- Forecast reproduced: Linear Regression MAE 4.820, RMSE 5.904;
  baseline MAE 5.182, Random Forest MAE 5.696. Synthetic dataset only.
- Synthetic data: 4,324 orders; 4,212 completed; 7,825 item lines;
  15,433 units; Rp351,577,000. Eight simulated menus, not the 35-SKU POS catalog.
- Frontend: 57 automated tests, lint and production build passed using
  preinstalled dependencies.
- Backend: 12 node:test results passed for read-only auth middleware.
  Additional backend subset: 134 tests passed (including those 12); the AI client test file could not start because helmet is absent in the workspace. Full backend and live Streamlit UI tests are still pending.
- A synthetic adapter check against the 35-SKU seeded backend catalog passed: 35 distinct SKU/name-variant labels, 9 categories and reconciled totals.
- Python app/adapter/forecast syntax compilation passed.
- No database writes, no changes to deployed environment.

## Before production release
- Run npm ci and the full backend and frontend test suites in the team's environment.
- Install dashboard requirements and run Streamlit locally; inspect all tabs and filters.
- Review the pull request with the DS engineer; merge to dev, then main.
- Deploy integrated Streamlit app, configure backend read-only credentials and
  frontend dashboard URL; verify HTTP 401/403 and authenticated GET 200.
- Compare live POS demo transaction aggregates with dashboard, including a
  team-approved test checkout. Do not use dummy numbers as actual business revenue.
- Verify the final submission archive contains only approved source, data and
  deliverables (no .env, database dumps, venv, node_modules or tokens).
