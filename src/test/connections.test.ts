import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const state: {
    user: { id: string; email: string; name: string } | null;
    row: Record<string, any>;
    inserted: Record<string, any> | null;
    rpcName: string | null;
    rpcArgs: Record<string, unknown> | null;
    rpcError: Error | null;
    invitation: Record<string, any> | null;
  } = {
    user: { id: "inviter-id", email: "owner@example.com", name: "Asha Rao" },
    row: {},
    inserted: null,
    rpcName: null,
    rpcArgs: null,
    rpcError: null,
    invitation: null,
  };
  const client = {
    from: vi.fn(() => {
      const builder: any = {
        select: vi.fn(() => builder),
        order: vi.fn(async () => ({ data: [state.row], error: null })),
        insert: vi.fn((value) => {
          state.inserted = value;
          state.row = {
            id: "connection-id",
            owner_id: state.user?.id,
            email: "family@example.com",
            kind: "family",
            status: "pending",
            token: "private-invite-token",
            sharing: {},
            accepted_by: null,
            responded_by: null,
            responded_at: null,
            expires_at: "2099-01-01T00:00:00.000Z",
            created_at: "2026-01-01T00:00:00.000Z",
            ...value,
          };
          return builder;
        }),
        single: vi.fn(async () => ({ data: state.row, error: null })),
      };
      return builder;
    }),
    rpc: vi.fn(async (name: string, args: Record<string, unknown>) => {
      state.rpcName = name;
      state.rpcArgs = args;
      if (state.rpcError) return { data: null, error: state.rpcError };
      return { data: state.invitation ? [state.invitation] : [], error: null };
    }),
  };
  return { state, client };
});

vi.mock("@/services/auth", () => ({ getCurrentUser: async () => mocks.state.user }));
vi.mock("@/lib/supabase", () => ({ getSupabase: () => mocks.client }));

import {
  createInvitation,
  getInvitation,
  inviteLink,
  listConnections,
  respondInvitation,
} from "@/services/connections";

beforeEach(() => {
  mocks.state.user = { id: "inviter-id", email: "owner@example.com", name: "Asha Rao" };
  mocks.state.inserted = null;
  mocks.state.rpcName = null;
  mocks.state.rpcArgs = null;
  mocks.state.rpcError = null;
  mocks.state.invitation = null;
  mocks.state.row = {
    id: "connection-id",
    owner_id: "inviter-id",
    email: "family@example.com",
    kind: "family",
    status: "pending",
    token: "private-invite-token",
    sharing: {},
    accepted_by: null,
    responded_by: null,
    responded_at: null,
    expires_at: "2099-01-01T00:00:00.000Z",
    created_at: "2026-01-01T00:00:00.000Z",
  };
});

describe("account invitations", () => {
  it("creates a normalized pending invitation, retains its token and builds a URL", async () => {
    const connection = await createInvitation(" Family@Example.com ", "family", {
      relationship: "Granddaughter",
      permission: "Can edit",
    });

    expect(mocks.state.inserted).toEqual({
      owner_id: "inviter-id",
      email: "family@example.com",
      kind: "family",
      sharing: { relationship: "Granddaughter", requested_permission: "Can edit" },
    });
    expect(connection.invite_token).toBe("private-invite-token");
    expect(inviteLink(connection.invite_token)).toBe(
      `${window.location.origin}/invite/private-invite-token`,
    );
  });

  it("blocks self-invites before inserting", async () => {
    await expect(createInvitation("OWNER@example.com", "family")).rejects.toThrow(/own email/);
    expect(mocks.state.inserted).toBeNull();
  });

  it("uses the restricted invitation RPC to return inviter details and pending status", async () => {
    mocks.state.invitation = {
      kind: "professional",
      status: "pending",
      inviter_name: "Asha Rao",
      relationship: "Care coordinator",
      requested_permission: "Can view",
    };
    const invitation = await getInvitation("private-invite-token");

    expect(mocks.state.rpcName).toBe("get_invitation");
    expect(mocks.state.rpcArgs).toEqual({ p_token: "private-invite-token" });
    expect(invitation).toMatchObject({
      kind: "professional",
      status: "pending",
      inviter_name: "Asha Rao",
      relationship: "Care coordinator",
      requested_permission: "Can view",
    });
  });

  it("passes accept and decline through the atomic acceptance RPC and surfaces reused-token errors", async () => {
    await respondInvitation("private-invite-token", true);
    expect(mocks.state.rpcName).toBe("accept_invitation");
    expect(mocks.state.rpcArgs).toEqual({ p_token: "private-invite-token", p_accept: true });

    await respondInvitation("private-invite-token", false);
    expect(mocks.state.rpcArgs).toEqual({ p_token: "private-invite-token", p_accept: false });

    mocks.state.rpcError = new Error("Invitation not found, expired, or no longer pending");
    await expect(respondInvitation("private-invite-token", true)).rejects.toThrow(
      /no longer pending/,
    );
  });

  it("lists a recipient's accepted connection by asking the scoped RPC for the inviter's name", async () => {
    mocks.state.user = { id: "recipient-id", email: "family@example.com", name: "Mira Rao" };
    mocks.state.row = {
      ...mocks.state.row,
      accepted_by: "recipient-id",
      responded_by: "recipient-id",
      status: "accepted",
    };
    mocks.state.invitation = {
      kind: "family",
      status: "accepted",
      inviter_name: "Asha Rao",
      relationship: "Granddaughter",
      requested_permission: "Can view",
    };

    const connections = await listConnections();
    expect(connections[0]).toMatchObject({
      status: "active",
      is_recipient: true,
      inviter_name: "Asha Rao",
    });
  });

  it("does not treat an invitation the RPC hides as a valid invitation", async () => {
    mocks.state.invitation = null;
    expect(await getInvitation("token-for-someone-else")).toBeNull();
  });
});
