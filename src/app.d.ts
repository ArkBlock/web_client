import type { AuthUser } from "$lib/scripts/test/ui/auth.svelte";

declare global {
  namespace App {
    // interface Error {}
    interface Locals {
      authUser: AuthUser | null;
    }
    // interface PageData {}
    // interface PageState {}
    // interface Platform {}
  }
}

export {};
