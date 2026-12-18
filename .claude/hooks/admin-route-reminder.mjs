let input = '';
process.stdin.on('data', (chunk) => (input += chunk));
process.stdin.on('end', () => {
  let payload = {};
  try {
    payload = JSON.parse(input || '{}');
  } catch {
    return;
  }
  const { tool_name: toolName = '', tool_input: toolInput = {} } = payload;
  const filePath = String(toolInput.file_path ?? '').replaceAll('\\', '/');

  // Fire only when BOTH match: an edit tool (never Read or other tools) AND a server admin routes file
  // (never unrelated files): the old single-file names, or any .ts file in server/src/routes/admin/.
  if (
    /^(Edit|Write|MultiEdit)$/.test(toolName) &&
    /server\/src\/routes\/admin((-routes|\.routes)?\.ts|\/.+\.ts)$/.test(filePath)
  ) {
    const message =
      'Admin routes edited: confirm requireAdmin middleware is attached to every new route.';
    process.stdout.write(
      JSON.stringify({
        systemMessage: message,
        hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: message },
      }),
    );
  }
});
