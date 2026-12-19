/**
 * Second startup file. Setup Node.js App should use app.js, but apps created before the
 * next-app/ layout point at server.js, and LiteSpeed can keep using the old setting after it
 * is changed in the panel. This file only runs app.js, so either setting starts the same app.
 * (The Next.js server itself is next-app/server.js.)
 */
"use strict";

require("./app.js");
