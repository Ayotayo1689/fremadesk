import { ApolloClient, InMemoryCache } from "@apollo/client";
import { mockLink } from "./mockLink";

export const apolloClient = new ApolloClient({
  link: mockLink,
  cache: new InMemoryCache({
    typePolicies: {
      Query: {
        fields: {
          workspaceContent: { keyArgs: ["workspaceId"] },
          permissions: { keyArgs: ["workspaceId", "role"] },
          contentItem: { keyArgs: ["workspaceId", "contentId"] },
        },
      },
      ContentItem: { keyFields: ["workspaceId", "id"] },
    },
  }),
});
