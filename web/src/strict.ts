import { config } from "zod";

// The page's security policy forbids building code from text, so zod must not try.
config({ jitless: true });
