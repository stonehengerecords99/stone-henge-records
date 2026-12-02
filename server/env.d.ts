import "cookie-session";

declare module "cookie-session" {
  interface CookieSessionObject {
    authenticated?: boolean;
  }
}