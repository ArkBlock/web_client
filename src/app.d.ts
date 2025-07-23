import type { AuthUser } from "$lib/api/user";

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
