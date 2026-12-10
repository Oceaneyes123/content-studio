import { closeSync, openSync } from "node:fs";
import { databasePath } from "../src/server/database-path";

// Open in append mode so first-run Windows migrations get an existing file.
closeSync(openSync(databasePath, "a"));
