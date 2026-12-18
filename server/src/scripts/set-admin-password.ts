// Sets (or resets) the site owner's admin password (docs/auth.md#owner-account).
// The password is read from the keyboard with echo off: never from an argument, a pipe or a file.
//   npm run admin:set-password -w server
// It resets the lockout and signs out every session.
import { passwordSchema } from '@my-portfolio/shared';

import { prisma } from '../lib/prisma.js';
import { setOwnerPassword } from '../services/auth.js';

const ENTER = new Set(['\r', '\n']);
const CTRL_C = '\u0003';
const BACKSPACE = new Set(['\u007f', '\b']);

function promptHidden(question: string): Promise<string> {
  const { stdin, stdout } = process;
  if (!stdin.isTTY) {
    return Promise.reject(
      new Error(
        'Run this in an interactive terminal (PowerShell, cmd or a Unix terminal). ' +
          'The password is only read from the keyboard.',
      ),
    );
  }

  return new Promise((resolve, reject) => {
    let value = '';
    stdout.write(question);
    stdin.setRawMode(true);
    stdin.setEncoding('utf8');
    stdin.resume();

    const finish = (error?: Error) => {
      stdin.off('data', onData);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write('\n');
      if (error) reject(error);
      else resolve(value);
    };

    function onData(chunk: string) {
      for (const char of chunk) {
        if (ENTER.has(char)) return finish();
        if (char === CTRL_C) return finish(new Error('Cancelled.'));
        if (BACKSPACE.has(char)) value = value.slice(0, -1);
        else value += char;
      }
    }

    stdin.on('data', onData);
  });
}

async function main(): Promise<void> {
  const password = await promptHidden('New admin password (12–128 characters): ');
  const parsed = passwordSchema.safeParse(password);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? 'Invalid password');
  }
  const again = await promptHidden('Repeat it: ');
  if (again !== password) throw new Error('The passwords do not match. Nothing was changed.');

  const owner = await setOwnerPassword(parsed.data);
  console.log(`Password set for ${owner.name}. All sessions were signed out.`);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : 'Something went wrong.');
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
