import {execFileSync} from 'node:child_process';

// Run for direct Remotion CLI invocations as well as npm studio and still.
execFileSync(process.execPath, ['src/characters/prepare.mjs'], {stdio: 'inherit'});
