import { readFile } from 'node:fs/promises';

const pageId = '1461463447052349';
const token = process.env.FACEBOOK_PAGE_ACCESS_TOKEN;
const graphRoot = 'https://graph.facebook.com/v22.0/';
const postIdPattern = new RegExp(`^${pageId}_\\d+$`);
const commentIdPattern = /^\d+_\d+$/;

async function graph(path, fields, options = {}) {
  const url = new URL(path, graphRoot);
  const method = options.message === undefined ? 'GET' : 'POST';
  if (fields) url.searchParams.set('fields', fields);
  if (options.limit) url.searchParams.set('limit', options.limit);
  if (options.order) url.searchParams.set('order', options.order);
  if (options.after) url.searchParams.set('after', options.after);

  let response;
  let result;
  try {
    response = await fetch(url, {
      method,
      redirect: 'error',
      headers: { Authorization: `Bearer ${token}` },
      body: method === 'POST' ? new URLSearchParams({ message: options.message }) : undefined,
      signal: AbortSignal.timeout(30_000),
    });
    result = await response.json();
  } catch {
    throw new Error(`Graph API ${method} did not return a usable response.`);
  }
  if (!response.ok || result.error) {
    const code = Number.isInteger(result.error?.code) ? result.error.code : 'unknown';
    const subcode = Number.isInteger(result.error?.error_subcode) ? ` / ${result.error.error_subcode}` : '';
    throw new Error(`Graph API ${method} failed (HTTP ${response.status}, code ${code}${subcode}).`);
  }
  return result;
}

function printPage(result) {
  if (!Array.isArray(result.data)) throw new Error('Graph API returned no result list.');
  console.log(JSON.stringify({ data: result.data, after: result.paging?.next ? result.paging.cursors?.after : undefined }, null, 2));
}

async function postReplies(planPath) {
  const raw = await readFile(planPath, 'utf8');
  const plan = JSON.parse(raw.replace(/^\uFEFF/, ''));
  if (!Array.isArray(plan) || plan.length === 0) throw new Error('Reply plan must be a nonempty array.');

  const seen = new Set();
  for (const entry of plan) {
    if (typeof entry?.commentId !== 'string' || !commentIdPattern.test(entry.commentId)
        || typeof entry.expectedComment !== 'string' || !entry.expectedComment.trim()
        || typeof entry.reply !== 'string' || !entry.reply.trim()) {
      throw new Error('Every entry requires a commentId, expectedComment, and reply.');
    }
    if (seen.has(entry.commentId)) throw new Error('Reply plan contains a duplicate comment ID.');
    seen.add(entry.commentId);
  }

  for (const { commentId, expectedComment, reply } of plan) {
    const [postId] = commentId.split('_');
    const post = await graph(`${pageId}_${postId}`, 'id');
    if (post.id !== `${pageId}_${postId}`) throw new Error(`Could not verify Page post for ${commentId}.`);
    const comment = await graph(commentId, 'id,from,message,comment_count');
    if (comment.id !== commentId || comment.message !== expectedComment
        || comment.comment_count !== 0 || comment.from?.id === pageId) {
      console.log(JSON.stringify({ status: 'skipped', commentId }));
      continue;
    }

    let created;
    try {
      created = await graph(`${commentId}/comments`, undefined, { message: reply });
      if (typeof created.id !== 'string' || !commentIdPattern.test(created.id)) {
        throw new Error('Graph API did not return a reply ID.');
      }
      const saved = await graph(created.id, 'id,from,message,parent');
      if (saved.id !== created.id || saved.from?.id !== pageId
          || saved.parent?.id !== commentId || saved.message !== reply) {
        throw new Error('Reply readback did not match the plan.');
      }
    } catch (error) {
      console.log(JSON.stringify({ status: 'unverified', commentId, replyId: created?.id }));
      throw new Error(`${error.message} Read the comment thread before retrying.`);
    }
    console.log(JSON.stringify({ status: 'verified', commentId, replyId: created.id }));
  }
}

async function main() {
  const [command, target, cursor] = process.argv.slice(2);
  const valid = (command === 'posts' && !cursor)
    || (command === 'comments' && postIdPattern.test(target ?? ''))
    || (command === 'thread' && commentIdPattern.test(target ?? ''))
    || (command === 'reply' && target && !cursor);
  if (!valid || process.argv.length > 5) {
    throw new Error('Use posts [after], comments <post-id> [after], thread <comment-id> [after], or reply <plan-file>.');
  }
  if (!token || process.env.FACEBOOK_PAGE_ID !== pageId) {
    throw new Error('Configure FACEBOOK_PAGE_ACCESS_TOKEN and the Bakit Nga Ba FACEBOOK_PAGE_ID in .env.');
  }
  const identity = await graph('me', 'id,name');
  if (identity.id !== pageId) throw new Error('Facebook token belongs to a different account.');

  if (command === 'reply') {
    await postReplies(target);
    return;
  }
  if (command === 'posts') {
    printPage(await graph(`${pageId}/posts`, 'id,message,permalink_url', { limit: 15, after: target }));
    return;
  }
  printPage(await graph(`${target}/comments`, 'id,from,message,comment_count', {
    limit: 20, order: 'reverse_chronological', after: cursor,
  }));
}

main().catch((error) => {
  console.error(error instanceof SyntaxError ? 'Reply plan is not valid JSON.' : error.message);
  process.exitCode = 1;
});
