export type Role = "Owner" | "Editor" | "Viewer";
export type ContentType = "Article" | "Video" | "Podcast";
export type PublicationStatus = "Published" | "Draft" | "Scheduled";
export type ProcessingStatus = "Ready" | "Processing" | "Failed";

export interface Workspace {
  id: string;
  name: string;
  initials: string;
  color: string;
  itemCount: number;
}

export interface Permissions {
  view: boolean;
  edit: boolean;
  publish: boolean;
  unpublish: boolean;
}

export interface ContentItem {
  id: string;
  workspaceId: string;
  title: string;
  type: ContentType;
  status: PublicationStatus;
  visibility: "Public" | "Members only";
  updatedAt: string;
  processing: ProcessingStatus;
  thumbnail: string;
  author: string;
  summary: string;
}

export const permissionsForRole: Record<Role, Permissions> = {
  Owner: { view: true, edit: true, publish: true, unpublish: true },
  Editor: { view: true, edit: true, publish: false, unpublish: false },
  Viewer: { view: true, edit: false, publish: false, unpublish: false },
};
