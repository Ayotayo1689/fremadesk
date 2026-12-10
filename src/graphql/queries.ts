import { gql } from "@apollo/client";

export const GET_WORKSPACES = gql`
  query GetWorkspaces {
    workspaces { id name initials color itemCount }
  }
`;

export const GET_PERMISSIONS = gql`
  query GetWorkspacePermissions($workspaceId: ID!, $role: String!) {
    permissions(workspaceId: $workspaceId, role: $role) { view edit publish unpublish }
  }
`;

export const GET_CONTENT = gql`
  query GetWorkspaceContent($workspaceId: ID!) {
    workspaceContent(workspaceId: $workspaceId) {
      workspaceId
      items { id workspaceId title type status visibility updatedAt processing thumbnail author summary }
    }
  }
`;

export const GET_CONTENT_ITEM = gql`
  query GetContentItem($workspaceId: ID!, $contentId: ID!) {
    contentItem(workspaceId: $workspaceId, contentId: $contentId) {
      id workspaceId title type status visibility updatedAt processing thumbnail author summary
    }
  }
`;

export const CREATE_CONTENT = gql`
  mutation CreateContentDraft($workspaceId: ID!, $title: String!, $type: String!, $role: String!) {
    createContentDraft(workspaceId: $workspaceId, title: $title, type: $type, role: $role) {
      id workspaceId title type status visibility updatedAt processing thumbnail author summary
    }
  }
`;

export const UPDATE_CONTENT = gql`
  mutation UpdateContentMetadata($workspaceId: ID!, $contentId: ID!, $title: String!, $visibility: String!, $thumbnail: String!, $role: String!) {
    updateContentMetadata(workspaceId: $workspaceId, contentId: $contentId, title: $title, visibility: $visibility, thumbnail: $thumbnail, role: $role) {
      id workspaceId title type status visibility updatedAt processing thumbnail author summary
    }
  }
`;

export const PUBLISH_CONTENT = gql`
  mutation PublishContent($workspaceId: ID!, $contentId: ID!, $role: String!, $timeoutAfterCommit: Boolean!) {
    publishContent(workspaceId: $workspaceId, contentId: $contentId, role: $role, timeoutAfterCommit: $timeoutAfterCommit) {
      id workspaceId title type status visibility updatedAt processing thumbnail author summary
    }
  }
`;

export const UNPUBLISH_CONTENT = gql`
  mutation UnpublishContent($workspaceId: ID!, $contentId: ID!, $role: String!) {
    unpublishContent(workspaceId: $workspaceId, contentId: $contentId, role: $role) {
      id workspaceId title type status visibility updatedAt processing thumbnail author summary
    }
  }
`;
