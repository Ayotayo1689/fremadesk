# FrameDesk

FrameDesk is a responsive content management interface for two fictional media workspaces. It demonstrates workspace isolation, role-aware controls, GraphQL operations, and recoverable production failure scenarios.

## Run locally

```sh
npm install
npm run dev
```

Open the local Vite URL shown in the terminal. The mock service is fully in-memory; no backend credentials or external infrastructure are needed.

## Automated tests

Run the Playwright browser suite with:

```sh
npm test
```

The suite starts the Vite development server automatically and covers full and partial GraphQL errors (including retry), creating a draft, form placeholders and disabled states, and a rejected publish mutation. Playwright needs its Chromium browser installed; if it is missing, run `npx playwright install chromium`.

## Architecture

- `src/graphql/schema.graphql` describes the mock service contract. Typed operations live in `queries.ts`; deterministic mock data and backend-side authorization live in `mockLink.ts`.
- Apollo Client owns server data. Cache keys include workspace identity for content and details, preventing one workspace’s response from being rendered as another workspace’s data.
- React state owns view state: selected workspace and role, filters, search, open details, and demo controls. Switching workspaces clears the open detail and filters immediately.
- Role changes re-query permissions. The UI hides actions the current role cannot perform, while mutations independently enforce authorization in the mock service.
- Content mutations refetch the active workspace list and detail query to keep server state consistent. A publish timeout happens after the mock server commits; the interface asks the user to check status before acting again.
- The interface uses local shadcn/ui primitives in `src/components/ui`, built on the installed Radix packages, with shared CSS-variable tokens and a restrained paper, ink, and moss palette.

## Review scenarios

Use the **Review scenarios** controls below the content list:

1. **Workspace response race:** Select **Slow workspace A** to start a delayed Northstar content request, then switch to Fieldnotes. Fieldnotes stays visible; the delayed Northstar response cannot appear in its list. Reset demos to clear any queued delay.
2. **Role changes and backend rejection:** Open an item as Owner, switch to Editor, and confirm publish controls disappear without closing the detail panel. To show backend authorization as a separate safeguard, switch back to Owner, select **Revoke publish access**, open a draft and publish it. The visible Owner role remains unchanged, but the mock server rejects the mutation.
3. **Metadata authorization rejection:** Open an item with an editable role, select **Revoke edit access**, and save a metadata change. The mock server rejects the edit and the UI reports the failure.
4. **Uncertain publish result:** Open a ready draft, select **Publish timeout**, then publish. The server commits the status but the client receives a timeout. Select **Check status** in the detail panel to reconcile from the server; do not repeat the publish.
5. **Processing guard:** Open a video marked **Processing**. Publishing is disabled and the detail panel explains why.
6. **GraphQL query failures:** Select **Fail next content request** or **Return partial content** to see the full-error and partial-data states, then retry the request.

The scenarios are deterministic and can be reset from the same panel. Workspace and authorization state is held in the browser for the current session.

## Assessment scope

This is a focused assessment prototype. Draft creation and content mutations use the in-memory mock GraphQL service. Cover upload and team invitations do not connect to a backend; the invite control only copies a demo link. Mock data resets when the page reloads.
