import { ApolloLink } from "@apollo/client";
import { Observable } from "@apollo/client/utilities";
import { GraphQLError } from "graphql";
import type { ContentItem, Role, Workspace } from "./types";
import { permissionsForRole } from "./types";

export const workspaces: Workspace[] = [
  { id: "northstar", name: "Northstar Media", initials: "N", color: "violet", itemCount: 128 },
  { id: "fieldnotes", name: "Fieldnotes Studio", initials: "F", color: "mint", itemCount: 64 },
];

const photos = [
  "photo-1499750310107-5fef28a66643", "photo-1500530855697-b586d89ba3ee", "photo-1531058020387-3be344556be6",
  "photo-1516321318423-f06f85e504b3", "photo-1497366754035-f200968a6e72", "photo-1500534623283-312aade485b7",
  "photo-1516321497487-e288fb19713f", "photo-1497366216548-37526070297c", "photo-1500534314209-a25ddb2bd429",
  "photo-1516321165247-4aa89a48be28", "photo-1497366811353-6870744d04b2", "photo-1531297484001-80022131f5a1",
];

const makeItem = (id: string, workspaceId: string, title: string, type: ContentItem["type"], status: ContentItem["status"], processing: ContentItem["processing"], index: number): ContentItem => ({
  id, workspaceId, title, type, status, processing,
  visibility: index % 3 === 0 ? "Members only" : "Public",
  updatedAt: `${index + 1}h ago`,
  thumbnail: `https://images.unsplash.com/${photos[index % photos.length]}?auto=format&fit=crop&w=720&q=80`,
  author: ["Sophie Chen", "Marcus Reid", "Ava Johnson", "Noah Williams"][index % 4],
  summary: "A thoughtful look at the people, ideas and small details shaping what comes next.",
});

const items: ContentItem[] = [
  makeItem("n-1", "northstar", "The quiet art of starting over", "Article", "Published", "Ready", 0),
  makeItem("n-2", "northstar", "Inside the makers’ morning ritual", "Video", "Draft", "Ready", 1),
  makeItem("n-3", "northstar", "A field guide to slower cities", "Article", "Scheduled", "Ready", 2),
  makeItem("n-4", "northstar", "The sound of the high desert", "Podcast", "Published", "Ready", 3),
  makeItem("n-5", "northstar", "Building a table that lasts", "Video", "Draft", "Processing", 4),
  makeItem("n-6", "northstar", "Letters from the coastline", "Article", "Published", "Ready", 5),
  makeItem("n-7", "northstar", "What we keep close", "Podcast", "Draft", "Ready", 6),
  makeItem("n-8", "northstar", "A new shape for the everyday", "Video", "Scheduled", "Ready", 7),
  makeItem("f-1", "fieldnotes", "Notes from a greener future", "Article", "Published", "Ready", 8),
  makeItem("f-2", "fieldnotes", "The studio, after hours", "Video", "Draft", "Processing", 9),
  makeItem("f-3", "fieldnotes", "Why the best ideas wander", "Podcast", "Published", "Ready", 10),
  makeItem("f-4", "fieldnotes", "An atlas of everyday rituals", "Article", "Scheduled", "Ready", 11),
];

const pause = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));
const itemFor = (workspaceId: string, id: string) => items.find((item) => item.workspaceId === workspaceId && item.id === id);
let nextDraftNumber = 1;

export const mockLink = new ApolloLink((operation) => new Observable((observer: { next: (arg0: { data?: Record<string, unknown>; errors?: GraphQLError[]; }) => void; complete: () => void; }) => {
  let cancelled = false;
  const run = async () => {
    const { operationName, variables } = operation;
    const workspaceId = String(variables.workspaceId ?? "");
    const shouldDelay = operationName === "GetWorkspaceContent" && workspaceId === "northstar" && sessionStorage.getItem("demo:slowNorthstar") === "true";
    if (shouldDelay) sessionStorage.removeItem("demo:slowNorthstar");
    if (shouldDelay) await pause(2200);
    else await pause(180);
    if (cancelled) return;
    let data: Record<string, unknown>;
    let errors: GraphQLError[] = [];
    switch (operationName) {
      case "GetWorkspaces":
        data = { workspaces };
        break;
      case "GetWorkspacePermissions":
        data = { permissions: permissionsForRole[variables.role as Role] ?? permissionsForRole.Viewer };
        break;
      case "GetWorkspaceContent": {
        if (sessionStorage.getItem("demo:failContent") === "true") {
          sessionStorage.removeItem("demo:failContent");
          throw new GraphQLError("The content service could not load this workspace. Try again.", { extensions: { code: "INTERNAL_SERVER_ERROR" } });
        }
        const workspaceItems = items.filter((item) => item.workspaceId === workspaceId);
        if (sessionStorage.getItem("demo:partialContent") === "true") {
          sessionStorage.removeItem("demo:partialContent");
          data = { workspaceContent: { workspaceId, items: workspaceItems.slice(0, 2) } };
          errors = [new GraphQLError("Some content could not be loaded.", { extensions: { code: "PARTIAL_DATA" } })];
        } else {
          data = { workspaceContent: { workspaceId, items: workspaceItems } };
        }
        break;
      }
      case "GetContentItem":
        data = { contentItem: itemFor(workspaceId, String(variables.contentId)) ?? null };
        break;
      case "CreateContentDraft": {
        if (variables.role === "Viewer") throw new GraphQLError("Your access does not allow creating content.", { extensions: { code: "FORBIDDEN" } });
        const draft: ContentItem = {
          id: `draft-${workspaceId}-${nextDraftNumber++}`,
          workspaceId,
          title: String(variables.title),
          type: variables.type as ContentItem["type"],
          status: "Draft",
          visibility: "Public",
          updatedAt: "Just now",
          processing: "Ready",
          thumbnail: items[0].thumbnail,
          author: "Alex Carter",
          summary: "A new draft, ready for your ideas.",
        };
        items.unshift(draft);
        data = { createContentDraft: draft };
        break;
      }
      case "UpdateContentMetadata": {
        if (variables.role === "Viewer" || sessionStorage.getItem("demo:rejectEdit") === "true") throw new GraphQLError("Your access changed. Metadata could not be saved.", { extensions: { code: "FORBIDDEN" } });
        const item = itemFor(workspaceId, String(variables.contentId));
        if (!item) throw new GraphQLError("Content was not found.", { extensions: { code: "NOT_FOUND" } });
        Object.assign(item, { title: variables.title, visibility: variables.visibility, thumbnail: variables.thumbnail, updatedAt: "Just now" });
        data = { updateContentMetadata: item };
        break;
      }
      case "PublishContent": {
        const rejectPublish = sessionStorage.getItem("demo:rejectPublish") === "true";
        if (rejectPublish) sessionStorage.removeItem("demo:rejectPublish");
        if (variables.role !== "Owner" || rejectPublish) throw new GraphQLError("Publishing requires Owner access. Your permissions may have changed.", { extensions: { code: "FORBIDDEN" } });
        const item = itemFor(workspaceId, String(variables.contentId));
        if (!item) throw new GraphQLError("Content was not found.", { extensions: { code: "NOT_FOUND" } });
        if (item.processing !== "Ready") throw new GraphQLError("This video is still processing and cannot be published yet.", { extensions: { code: "PROCESSING" } });
        item.status = "Published";
        item.updatedAt = "Just now";
        if (variables.timeoutAfterCommit) throw new Error("Connection timed out after the server saved your change. The result is uncertain.");
        data = { publishContent: item };
        break;
      }
      case "UnpublishContent": {
        if (variables.role !== "Owner") throw new GraphQLError("Unpublishing requires Owner access.", { extensions: { code: "FORBIDDEN" } });
        const item = itemFor(workspaceId, String(variables.contentId));
        if (!item) throw new GraphQLError("Content was not found.", { extensions: { code: "NOT_FOUND" } });
        item.status = "Draft";
        item.updatedAt = "Just now";
        data = { unpublishContent: item };
        break;
      }
      default:
        throw new GraphQLError(`Unknown operation: ${operationName}`);
    }
    observer.next({ data, ...(errors.length ? { errors } : {}) });
    observer.complete();
  };
  run().catch((error: unknown) => {
    if (!cancelled) {
      observer.next({ errors: [error instanceof GraphQLError ? error : new GraphQLError(error instanceof Error ? error.message : "Unexpected mock service error")] });
      observer.complete();
    }
  });
  return () => { cancelled = true; };
}));
