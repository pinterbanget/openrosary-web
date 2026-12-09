import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOTS = ['app', 'lib', 'scripts'];
const SOURCE = /\.(?:[cm]?[jt]sx?)$/;
const SUPPRESSION = /@ts-(?:ignore|nocheck|expect-error)|eslint-disable/;

function* sourceFiles(dir) {
    for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) yield* sourceFiles(path);
        else if (SOURCE.test(name) && path !== join('scripts', 'check-suppressions.mjs')) yield path;
    }
}

const offenders = [];
for (const root of ROOTS) {
    for (const file of sourceFiles(root)) {
        readFileSync(file, 'utf8').split('\n').forEach((line, index) => {
            if (SUPPRESSION.test(line)) offenders.push(`${file}:${index + 1}: ${line.trim()}`);
        });
    }
}

if (offenders.length > 0) {
    console.error(offenders.join('\n'));
    console.error(
        '\nLint and type suppressions are banned. Fix the type, or fix the hook dependencies the suppression hides. ' +
            'This repo runs no ESLint, so an eslint-disable comment suppresses nothing.',
    );
    process.exit(1);
}
