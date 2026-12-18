"use client";

import { useMutation } from "@tanstack/react-query";

import { logout } from "@/services/auth";

// No cache work here: the caller leaves the app with a full page load, which
// drops every cached query (and the router cache) at once.
export function useLogoutMutation() {
  return useMutation({ mutationFn: logout });
}
